# Conduit Backend — Design

This document is the handoff for a fresh implementation of the RealWorld
("Conduit") API, pinned at the spec in `spec/openapi.yml`, extended by the
three requirements in `spec/SPEC-DELTA.md` (rate limiting, audit log,
revision history). It describes the system to build, not the code. The
conformance gate is `spec/hurl/*.hurl` and `spec/delta-hurl/*.hurl` passing
unmodified.

The design targets a **modular monolith**: one deployable service, internally
partitioned into components with enforced boundaries. Nothing here requires
a specific language or framework; the names below are the contract engineers
are expected to honor in module/package/class names so the system stays
legible to the next person who opens it.

## Components

- **HTTP Router** — maps each `openapi.yml` path/method pair to a handler; owns path/query parameter parsing and response serialization, nothing else.
- **Auth Middleware** — extracts and verifies the `Authorization: Token` header, resolves it to a user id, and attaches it to the request context; does not decide whether a route requires auth (routes declare that).
- **Rate Limit Middleware** — enforces D1's 60-mutations/60s rolling window per authenticated user; sits after Auth Middleware, before any handler runs.
- **Auth Service** — registration, login, password hashing/verification, JWT issuance; the only component that reads or writes password hashes.
- **User Service** — current-user read/update (`GET/PUT /api/user`), the only writer of `User` profile fields (email, username, bio, image, password).
- **Profile Service** — public profile view and the follow/unfollow relationship.
- **Article Service** — article CRUD, listing/filtering, and the feed; the only writer of `Article` rows and the only component permitted to invoke Revision Store writes.
- **Favorite Service** — favorite/unfavorite an article and favorite counts; owns the `Favorite` join, does not touch `Article` body fields.
- **Comment Service** — comment CRUD scoped to an article.
- **Tag Service** — derives the global tag list from article tags; no writable state of its own beyond what `Article Service` produces.
- **Audit Log Service** — D2: appends one audit record per successful mutation and serves `GET /api/audit`; the only writer and reader of the `AuditRecord` store (reader is scoped per-caller).
- **Revision Store** — D3: persists the pre-update snapshot of an article on every `PUT /articles/:slug` and serves `GET /articles/:slug/revisions`; the only writer/reader of `Revision` rows, invoked only by Article Service.
- **Audit Interceptor** — cross-cutting hook, invoked by the router after a handler returns a successful mutation response, that maps the route + outcome to an audit call via the fixed action table in D2; the only caller of Audit Log Service's write path.
- **Persistence Layer** — the storage abstraction (repositories/DAOs) that every service above uses instead of touching the database directly; owns transactions and schema migrations.
- **Error Mapper** — translates domain errors (not found, forbidden, validation, conflict, rate-limited) raised by any service into the RealWorld `{ "errors": { "<key>": ["<msg>"] } }` envelope and the correct HTTP status; the single place status codes are decided.
- **Slug Generator** — derives a URL slug from an article title at creation time and resolves slug collisions; used only by Article Service.

## Boundaries and data ownership

Ownership rule: **each entity has exactly one component that may write it.**
Everyone else reads through that component's public interface (an in-process
service call, not a shared table or ORM model reached around the owner).

| Entity | Owner (read+write) | Who else reads it, and how |
| --- | --- | --- |
| `User` (credentials) | Auth Service | User Service reads it during profile update to check email/username uniqueness, via Auth Service's `findByEmail`/`findByUsername`, never by querying the users table directly |
| `User` (profile fields) | User Service | Profile Service reads it (via a `getPublicProfile(username)` call) to build `Profile` views; Article/Comment Service embed the author's `Profile` the same way |
| `Follow` (follower→followee edge) | Profile Service | Article Service reads it (via `isFollowing(userId, authorId)`) to compute `article.author.following` and to build the feed |
| `Article` | Article Service | Favorite Service reads article existence/author via Article Service before toggling a favorite; Comment Service reads article existence the same way; nobody else writes `title`, `slug`, `description`, `body`, `tagList` |
| `Favorite` | Favorite Service | Article Service reads aggregate favorite count and the caller's favorited flag via a `getFavoriteState(articleId, userId)` call — Article Service never touches the `Favorite` table directly |
| `Comment` | Comment Service | Article Service does not read comments (comments are not embedded in article responses) |
| `Tag` | derived from `Article.tagList` at read time by Tag Service | no independent write path; Tag Service has no writer |
| `Revision` | Revision Store | Only Article Service calls it, and only from inside the `updateArticle` transaction; no other component may read or write revisions |
| `AuditRecord` | Audit Log Service | Only the Audit Interceptor writes; only the authenticated caller's own records are readable, enforced inside Audit Log Service, not at the router |
| Rate-limit counters | Rate Limit Middleware | Owns its own counter store (in-memory or a fast KV such as Redis); no other component reads or writes it |

Two rules that follow from the table and are easy to violate by accident:

1. **No handler talks to the Persistence Layer directly for another
   component's entity.** If Comment Service needs to know an article
   exists, it calls Article Service's `getBySlug`, not a shared
   `articles` repository. This is what keeps "who owns this write" a fact
   about the code, not a convention people forget.
2. **The Audit Interceptor and Rate Limit Middleware are the only two
   components allowed to run for every mutation regardless of which
   service handles it.** Both are implemented once, at the router/middleware
   layer, and are not reimplemented per-service. This is what makes D1 and
   D2 cross-cutting rather than tenets each service author must remember.

## Data model

Entities below are storage-level; API response shapes (`Article`,
`Profile`, etc. in `openapi.yml`) are views assembled from them, not stored
as-is (notably: `Profile.following` and `Article.favorited` are always
computed relative to the requesting user at read time, never stored).

**User**
- `id` (pk), `username` (unique), `email` (unique), `passwordHash`,
  `bio` (nullable), `image` (nullable), `createdAt`.
- Password policy (from `errors_auth.hurl`): 8–64+ chars accepted, no
  composition rules — validate length only, enforced in Auth/User Service,
  not in the Persistence Layer.

**Follow**
- `followerId` (fk User), `followeeId` (fk User), composite unique key,
  `createdAt`. No independent id needed.

**Article**
- `id` (pk), `slug` (unique, derived from title + disambiguator on
  collision), `title`, `description`, `body`, `authorId` (fk User),
  `createdAt`, `updatedAt`.
- `tagList`: many-to-many via an `ArticleTag(articleId, tag)` table, or a
  denormalized string array if the storage engine supports it natively —
  either way, owned exclusively by Article Service.

**Favorite**
- `userId` (fk User), `articleId` (fk Article), composite unique key,
  `createdAt`. `favoritesCount` on an article view is `COUNT(*)` over this
  table, not a stored counter, so it never drifts.

**Comment**
- `id` (pk, integer — the spec's `DeleteArticleComment` takes an integer
  `id`), `articleId` (fk Article), `authorId` (fk User), `body`,
  `createdAt`, `updatedAt`.

**Revision** (D3)
- `id` (pk), `articleId` (fk Article), `title`, `description`, `body`,
  `revisedAt`.
- Written inside the same transaction as an `UPDATE article`: before
  applying the incoming changes, copy the article's **current** row
  (title/description/body as they stood before this update) into a new
  `Revision` row. This is what makes "each revision is the state an
  update replaced" true by construction rather than by a formula applied
  later. `revisedAt` is the timestamp of the update that caused the
  revision, not of the original content.
- Cascade delete on article delete (D3: "deleting the article deletes its
  revisions").
- Not versioned itself — a revision is never updated or superseded, only
  created and (via cascade) deleted.

**AuditRecord** (D2)
- `id` (pk), `actorId` (fk User), `action` (enum: `create`, `update`,
  `delete`, `favorite`, `unfavorite`, `follow`, `unfollow` — closed set
  from the D2 table, not free text), `resourceType` (enum: `article`,
  `comment`, `profile`, `user`), `resourceId` (string — slug, comment id
  as string, or username depending on resourceType), `createdAt`.
- Insert-only. Nothing ever updates or deletes an `AuditRecord`; there is
  no API surface for it besides the D2 read endpoint.
- Indexed on `(actorId, createdAt desc)` — the only query pattern
  (`GET /api/audit`) is "this caller's records, newest first, paginated."

**RateLimitWindow** (D1, not persisted like the rest — see below)
- Conceptually `(userId, timestamps of recent mutations)`. Implemented as
  a sliding-window counter keyed by `userId`: either a timestamp deque
  trimmed to the last 60s on each check, or two fixed 60s buckets
  (current + previous) with a weighted estimate — either satisfies the
  acceptance test, which only checks the 61st-request boundary within one
  burst. This state is ephemeral and does not need to survive a process
  restart; treat it as a cache, not a system of record. If the deployment
  is multi-process, this store must be shared (e.g. Redis) or the limit
  becomes per-process instead of per-user — call this out explicitly to
  implementers as the one place a naive in-memory `Map` breaks the spec
  under horizontal scaling.

## Cross-cutting concerns

**Rate limiting (D1).** Implemented as middleware, not inside each service.
Placement in the request pipeline: after Auth Middleware resolves a user id
(so unauthenticated requests — register, login — are structurally exempt,
matching D2's "no user to attribute" rule) and before the route handler
runs, so a request that will be rejected never reaches business logic or
the database. Only `POST`/`PUT`/`DELETE` are checked; the middleware reads
the HTTP method directly off the request, not off a per-route flag, so a
new mutating route is covered automatically without a checklist to update.
On rejection, the middleware constructs the D1 error envelope itself and
short-circuits — it does not delegate to the Error Mapper, since a rate
limit is not a domain error any service raised. Successful requests record
the mutation as they enter the middleware (not after the handler succeeds)
so the count also includes what will become a 4xx business-logic failure
downstream (e.g. a 422 validation failure still counts as an attempted
mutation) — the spec caps *requests*, not *successful* requests; D2, by
contrast, only logs successes. Do not conflate the two counting rules.

**Audit log (D2).** Implemented as a post-handler interceptor at the router
layer, driven by a static table (route → action/resourceType) matching the
D2 table verbatim, not by scattering `auditLog.record(...)` calls through
each service. Concretely: each route registration carries an optional
audit descriptor (`{action, resourceType, resourceIdFrom: (req, res) =>
string}`); after a handler returns a 2xx, the router looks up the
descriptor, resolves `resourceId` from the response body (e.g. the created
comment's `id`, the article's `slug`), and calls Audit Log Service. This
keeps the D2 table in one file that is easy to audit against the spec table,
and keeps services ignorant of the fact that they're audited — a service
that starts returning 2xx for a case it didn't before gets audited for
free; a service that only ever fails never generates a spurious record,
because the interceptor gates on response status. `GET /api/audit` itself
is not audited (it's a read). Authorization for the read path (own records
only) is enforced inside Audit Log Service's query, not by filtering after
a full-table read.

**Revision history (D3).** Owned entirely by Article Service's update path,
not a generic "versioning" layer over every entity — D3 only applies to
articles. `updateArticle(slug, changes, callerId)` is a single transaction:
(1) load current article, (2) check `callerId == article.authorId` else
403, (3) write a `Revision` row from the pre-change field values, (4) apply
`changes` to the article, (5) commit. Steps 3 and 4 must be atomic together
— a crash between them must not leave an update applied without its
revision, or vice versa. `GET /articles/:slug/revisions` is a straight
read of the `Revision` table filtered by `articleId`, ordered by
`revisedAt desc`, gated by the same author check as the write path (D3:
"author only, anyone else 403" — note this is stricter than article read,
which is public).

**Error handling.** All three delta features introduce new error shapes
(429 for D1, 401/403 for D2/D3 reads) that must go through the same Error
Mapper as base-spec errors, so the envelope (`{"errors": {"<key>":
[...]}}`) is identical in shape everywhere. Rate limiting is the one
exception noted above (short-circuited before reaching a service), but its
output envelope shape is still produced by calling the same envelope
constructor the Error Mapper uses, not a separately maintained JSON
literal, so the two never drift apart.

**Transactions.** Persistence Layer must expose a transaction/unit-of-work
primitive used by: Article Service's update path (article + revision),
Favorite Service's toggle (avoid double-favorite races), and Auth Service's
registration (uniqueness check + insert). Everything else is a single
statement and needs no explicit transaction.

## Build order

1. **Persistence Layer + Error Mapper.** Every other component depends on
   both; get the repository interfaces, transaction primitive, and the
   error envelope format locked first so nobody builds against a moving
   target.
2. **Auth Service + Auth Middleware + User Service.** Nothing else works
   without registration, login, and token verification — including the
   delta features, which all require a resolved `userId`. Build and pass
   `spec/hurl/auth.hurl` and `errors_auth.hurl` before moving on.
3. **Profile Service** (get profile, follow/unfollow). Small, and Article
   Service's `author`/`following` fields depend on it.
4. **Article Service + Slug Generator + Tag Service**, without revisions
   yet. This is the largest component; get plain CRUD, filtering, and the
   feed passing `articles.hurl`, `feed.hurl`, `pagination.hurl`,
   `tags.hurl`, `errors_articles.hurl` before adding delta behavior on top
   of it.
5. **Favorite Service + Comment Service.** Both depend on Article Service
   existing but are independent of each other; can be built in parallel.
   Pass `favorites.hurl`, `comments.hurl`, `errors_comments.hurl`,
   `errors_profiles.hurl`, `errors_authorization.hurl`.
6. **Full base-spec conformance checkpoint.** Run all of `spec/hurl/`
   green before starting delta work — the delta tests assume a correct
   base implementation and will produce confusing failures otherwise.
7. **Revision Store, wired into Article Service's update path (D3).**
   Built now because it modifies the update transaction Article Service
   already owns; touching that transaction later, after other things
   depend on its exact behavior, is riskier. Pass `delta-hurl/revisions.hurl`.
8. **Rate Limit Middleware (D1).** Independent of everything except Auth
   Middleware (needs `userId`) and the router (needs to sit in the
   pipeline). Build after the base routes exist so there are real
   mutating endpoints to test the limiter against. Pass
   `delta-hurl/rate-limit.hurl`.
9. **Audit Interceptor + Audit Log Service (D2).** Built last because its
   static route→action table (in the Audit Interceptor) needs every
   mutating route already registered and stable — writing this table
   against a still-changing route set is where drift between the D2 table
   and reality would creep in. Pass `delta-hurl/audit-log.hurl`.
10. **Full conformance gate.** `spec/hurl/*.hurl` and
    `spec/delta-hurl/*.hurl` both green, in that order, is the definition
    of done.

Rationale for 7→8→9 specifically: each delta feature is cross-cutting in a
different way (D3 inside one service's transaction, D1 as middleware in
front of all services, D2 as an interceptor behind all services), and each
is easiest to get right once the thing it cross-cuts already has a stable
shape. Building them in the base spec's shadow, instead of interleaved
with it, is what keeps a implementer from having to hold "is this article
bug or a revision bug" in their head at the same time.
