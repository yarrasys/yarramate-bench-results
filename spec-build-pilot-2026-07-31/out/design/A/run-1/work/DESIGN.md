# Conduit Backend — Design

This document is the architecture for a backend implementing the pinned
RealWorld/Conduit `spec/openapi.yml`, plus the three delta requirements
in `spec/SPEC-DELTA.md`: per-user rate limiting (D1), an audit log (D2),
and article revision history (D3). It is written for implementers who
have not seen the spec discussion — every decision that isn't forced by
the spec is made explicit here, with the reasoning, so the same choice
doesn't have to be rediscovered per-file.

The system is a single deployable HTTP service backed by one relational
database. Nothing in the spec requires multiple services, a message
queue, or a cache tier, and introducing them would add coordination
problems the spec doesn't ask for. The design below is a modular
monolith: one process, clearly separated internal components, one
schema, with narrow internal interfaces between components so the
boundaries are enforced by convention and code review even though
there's no network hop forcing them.

## Components

- **HTTP Gateway** — routes requests to handlers, parses/validates JSON request bodies against the spec's shapes, serializes responses, and translates thrown domain errors into the standard `{ "errors": { field: [messages] } }` envelope with the correct status code.
- **Auth Middleware** — reads the `Authorization: Token <jwt>` header on protected routes, verifies and decodes the JWT, resolves it to a user id, and attaches the authenticated identity to the request context; emits 401 when the header is missing, malformed, or the token doesn't verify.
- **Rate Limiter** — cross-cutting middleware enforcing D1: rejects the 61st+ mutating request from an authenticated user inside a rolling 60-second window with 429.
- **Audit Recorder** — cross-cutting component that appends one audit record after each successful mutating request, per D2's fixed action table.
- **Auth Service** — registration and login: password hashing/verification and JWT issuance. Owns credential handling exclusively.
- **User Service** — reads and updates the current user's own profile fields (email, username, password, bio, image).
- **Profile Service** — public profile lookups by username and the follow/unfollow relationship between users.
- **Article Service** — article CRUD, slug generation and uniqueness, global/tag/author/favorited listing, and the following-authors feed. Owns the article aggregate, including its tag list.
- **Revision Store** — owns article revision snapshots created on every update (D3), and the author-only revision read path.
- **Comment Service** — comment CRUD scoped to a parent article.
- **Favorite Service** — favorite/unfavorite bookkeeping and the derived `favoritesCount`/`favorited` fields on articles.
- **Tag Service** — the distinct list of tags in use across all articles.
- **Audit Service** — owns the audit log store and the paginated, caller-scoped read path exposed at `GET /api/audit` (D2).
- **Persistence Layer (Repositories)** — one repository per aggregate (users, articles, tags, comments, favorites, follows, revisions, audit entries); the only components permitted to issue SQL.
- **Database** — the durable relational store; schema given in Data model.

Every request-handling component above the Persistence Layer is
otherwise stateless; all state lives in the Database (or, for the Rate
Limiter's counters, in a store described under Cross-cutting concerns).

## Boundaries and data ownership

Ownership is per-aggregate, and each aggregate has exactly one service
that may write it. Other components read that data only through the
owning service's interface, never by querying the owner's tables
directly — including across services that happen to share the
Persistence Layer. This is the rule most likely to erode under deadline
pressure (it's tempting for Comment Service to just join against the
articles table), so treat it as a hard boundary, not a guideline:

- **Auth Service** owns `users.password_hash` and JWT signing. No other
  component ever sees a plaintext password or the signing key.
- **User Service** owns the mutable profile fields on `users` (email,
  username, bio, image) reached through `GET/PUT /api/user`. It shares
  the `users` table with Auth Service but not the write path — Auth
  Service writes at registration, User Service writes on update.
- **Profile Service** owns the `follows` join table and is the only
  component that resolves "does A follow B" or lists followees. Article
  Service calls into it (not into the table) to build the feed.
- **Article Service** owns `articles` and each article's `tagList`. It
  is the only writer of article rows. Slug uniqueness is enforced here,
  not at the database layer alone (see Data model).
- **Revision Store** owns `article_revisions`. It is written only by
  Article Service's update path (in the same transaction as the update,
  see Cross-cutting concerns) and read only by its own author-checked
  query path — it does not expose a general query interface to other
  services.
- **Comment Service** owns `comments`. It depends on Article Service
  only to resolve a slug to an article id and to confirm the article
  exists (404 if not); it never writes to `articles`.
- **Favorite Service** owns the `favorites` join table and is the sole
  writer of it. Article Service calls it (not the table) to compute
  `favorited`/`favoritesCount` when assembling article responses.
- **Tag Service** is read-only over data Article Service owns (tags are
  stored as part of the article aggregate, not a separate write path);
  it exists as a separate component because tag listing has its own
  caching/derivation concern distinct from article assembly, not
  because it owns different data.
- **Audit Service** owns `audit_log`. It is written only by the Audit
  Recorder (never directly by domain services) and read only through
  `GET /api/audit`, scoped to the caller's own `user_id`.
- **Rate Limiter** owns its own counters, which are not part of the
  domain data model and are never exposed through any API (see
  Cross-cutting concerns for why they may live outside the relational
  Database entirely).

Two constraints apply across all of the above:

1. **No cross-table writes.** If a service needs data another service
   owns, it calls that service's in-process interface. This keeps the
   ownership map in this document accurate as the only source of truth
   for "who can change this row," which matters most for the Revision
   Store and Audit Service, where correctness depends on writes never
   being bypassed.
2. **The Persistence Layer is the only SQL boundary.** Services do not
   embed queries inline; they call a repository method. This is what
   makes "Article Service owns `articles`" enforceable in code review —
   a repository method has one caller-of-record.

## Data model

All entities are relational tables (or an equivalent embedded document
scheme, if the implementing team prefers a document store — see the
note at the end of this section). Fields marked "computed" are derived
at read time, not stored.

**users** — owned by Auth Service (write on create) / User Service
(write on update)
- `id` (PK)
- `username` (unique, not null)
- `email` (unique, not null)
- `password_hash` (not null)
- `bio` (nullable)
- `image` (nullable)
- `created_at`, `updated_at`

**follows** — owned by Profile Service
- `follower_id` (FK users.id)
- `followee_id` (FK users.id)
- composite PK `(follower_id, followee_id)`

**articles** — owned by Article Service
- `id` (PK)
- `slug` (unique, not null — derived from title at creation time, see
  below)
- `title`, `description`, `body` (not null)
- `tag_list` (ordered list of strings; store as a normalized
  `article_tags(article_id, tag)` table for queryability by tag filter,
  not as a JSON blob — the `GET /api/articles?tag=` filter needs an
  index on tag)
- `author_id` (FK users.id)
- `created_at`, `updated_at`

**favorites** — owned by Favorite Service
- `user_id` (FK users.id)
- `article_id` (FK articles.id)
- composite PK `(user_id, article_id)`
- `favoritesCount` on an article response is `count(*)` over this table
  for the article (computed); `favorited` is `exists(...)` for the
  requesting user (computed, false/omitted-check if unauthenticated)

**comments** — owned by Comment Service
- `id` (PK, integer — the spec's `DeleteArticleComment` takes an
  integer `id`)
- `article_id` (FK articles.id)
- `author_id` (FK users.id)
- `body` (not null)
- `created_at`, `updated_at`

**article_revisions** — owned by Revision Store (D3)
- `id` (PK)
- `article_id` (FK articles.id, cascade delete — "deleting the article
  deletes its revisions" is enforced here, at the database level via
  `ON DELETE CASCADE`, not by application code remembering to clean up)
- `title`, `description`, `body` — the *replaced* state, i.e. a
  snapshot taken immediately before an update is applied
- `revised_at` (timestamp of the update that created this revision)

Revisions are ordered newest-first at read time (`ORDER BY revised_at
DESC`); the most recent revision is the state immediately prior to the
article's current one.

**audit_log** — owned by Audit Service (D2)
- `id` (PK)
- `user_id` (FK users.id — the actor; every row has exactly one, since
  unauthenticated mutations are never recorded)
- `action` (string — one of the fixed verbs in the D2 table: `create`,
  `update`, `delete`, `favorite`, `unfavorite`, `follow`, `unfollow`)
- `resource_type` (string — `article` | `comment` | `profile` | `user`)
- `resource_id` (string — a slug, comment id, or username, per the D2
  table; stored as a string even for comment ids to keep the column
  polymorphic across resource types)
- `created_at`

**Relationships summary:** a `User` authors many `Article`s and
`Comment`s, follows and is followed by many other `User`s (self-join via
`follows`), favorites many `Article`s (via `favorites`), and has many
`audit_log` entries. An `Article` has many `Comment`s, many
`article_revisions`, and many tags (via `article_tags`); deleting an
article cascades to its comments and revisions but not to its
`audit_log` entries (the audit trail is append-only and outlives the
resource it references, by design — D2 doesn't say otherwise, and an
audit trail that disappears when its subject is deleted defeats the
point of auditing).

**Slug generation:** on create, slugify the title (lowercase, spaces to
hyphens, strip non-alphanumerics); if the slug already exists, append a
short random or numeric suffix and retry until unique, inside the same
transaction as the insert to avoid a race between the uniqueness check
and the write. Title updates do **not** change the slug — the delta's
revision tests rely on the slug staying stable across updates, and nothing
in the base spec requires re-slugging on `PUT`.

**Document-store note:** if the implementing team prefers Mongo-style
storage, the same ownership boundaries apply — each "table" above
becomes a collection with the same fields, `article_tags` and
`favorites`/`follows` become arrays or embedded sets, and uniqueness
constraints become application-enforced with a supporting index. The
component boundaries in this document do not depend on which storage
technology is chosen; only the Persistence Layer's internals do.

## Cross-cutting concerns

### D1 — Rate limiting

The Rate Limiter sits in the middleware chain **after** Auth Middleware
(it needs the resolved user id) and **before** the request reaches any
service. It applies only to requests whose method is POST, PUT, or
DELETE, and only when Auth Middleware successfully resolved a user
(unauthenticated mutations — register, login — never reach this check
because there is no user to attribute the count to, exactly as D1
specifies).

Algorithm: for the resolved user id, maintain a rolling log of mutation
timestamps. On each mutating request:

1. Drop timestamps older than 60 seconds from now.
2. If the remaining count is already ≥ 60, reject with 429 and the
   `rate-limit` error envelope, **without** recording this attempt (a
   rejected request shouldn't itself count toward future windows).
3. Otherwise, record this request's timestamp and allow it through.

This must be an atomic check-and-record per user (two concurrent
requests from the same user must not both read "59 so far" and both
proceed to 61) — implement it as a single atomic operation in whatever
store backs it (e.g., a Lua script or `MULTI` transaction against
Redis, or a mutex-guarded structure if it's in-process), not as a
separate read followed by a separate write.

**Where the counters live** is a deliberately separate decision from
where domain data lives: these counters are high-write, short-lived,
and never queried by anything except this one middleware, so they do
not belong in the relational Database next to durable domain rows. A
single-process deployment can keep them in an in-memory structure
keyed by user id; a multi-instance deployment needs a shared store
(Redis is the natural choice — sorted sets map directly onto "rolling
window of timestamps"). Because this is genuinely a deployment
decision rather than a domain one, the Rate Limiter should be built
behind a small internal interface (`allow(userId) -> bool`) so the
backing store is swappable without touching any other component.

### D2 — Audit log

The Audit Recorder is not generic request-logging middleware — it must
record the exact `(action, resourceType, resourceId)` triple from D2's
table, which varies per route and isn't recoverable from the HTTP
method and path alone (e.g., `POST /api/articles/:slug/favorite` maps
to action `favorite`, not `create`). Two ways to get this mapping
correct and keep it correct as routes evolve:

- Each mutating route handler, after its service call succeeds,
  explicitly calls `AuditService.record(actor, action, resourceType,
  resourceId)` with the literal values from the D2 table — the mapping
  lives at the call site, next to the route it describes.
- The record call happens only after the underlying service call
  returns successfully (no thrown error) and only for routes listed in
  the D2 table; a route not in that table (e.g. `GET` anything,
  `POST /users/login`) never calls it.

Recording should happen in the **same database transaction** as the
mutation it describes, not as a fire-and-forget side effect afterward.
The alternative — write the audit row after the transaction commits —
creates a window where the mutation succeeds but the process crashes
before the audit write, silently violating "every successful mutating
request must append one audit record." Same-transaction recording
makes that failure mode impossible by construction rather than by
best-effort retry logic.

`GET /api/audit` is a straight paginated query against `audit_log`
filtered to the caller's own `user_id` (never another user's, even for
the same route), newest-first, with `limit`/`offset` defaulting to
20/0 — the same pagination convention the base spec already uses
for articles, applied consistently.

### D3 — Revision history

Revision capture attaches to exactly one place: Article Service's
update path, and nowhere else. When `PUT /api/articles/:slug` is
handled:

1. Load the current article row.
2. Write a row to `article_revisions` containing the *current* title,
   description, and body (i.e., the state about to be replaced) with
   `revised_at = now`.
3. Apply the incoming changes to the article row.
4. Commit both writes in one transaction — a partial write (revision
   saved but update not applied, or vice versa) would corrupt the
   history's meaning ("each revision is the state an update replaced").

This is why Revision Store is listed as a distinct component from
Article Service in spite of being triggered from inside it: it has its
own storage, its own author-only authorization check on read (`GET
/api/articles/:slug/revisions` — 403 for non-authors, checked against
the article's `author_id`, not against anything revision-specific), and
its own lifecycle rule (cascade-deleted with the article). Keeping it
separate means a future change to how articles are updated doesn't have
to also carry revision logic through the same function by coincidence.

An article that has never been updated has zero revisions — no row is
written at creation time, only at each subsequent update, so
`revisionCount: 0` falls out of the schema naturally rather than
needing a special case.

## Build order

1. **Database schema + Persistence Layer.** Every other component
   depends on repositories existing; get the tables and repository
   interfaces (not full query logic) in place first so services can be
   built against a stable contract.
2. **HTTP Gateway skeleton + error envelope + Auth Middleware.**
   Nothing else can be integration-tested without a request pipeline
   and a way to produce the standard error shape; Auth Middleware in
   particular gates almost every other route, so it needs to exist
   (even against a stub Auth Service) before those routes do.
3. **Auth Service + User Service.** Registration and login are the
   entry point for every hurl scenario (base and delta) — every other
   test flow starts by creating a user and capturing a token.
4. **Rate Limiter, wired in now.** Unlike the Audit Recorder, this
   component's logic doesn't depend on which domain routes exist yet —
   it only needs "is this a mutating request from an authenticated
   user." Wiring it into the middleware chain immediately means every
   route added afterward is automatically covered, instead of needing
   a retrofit pass later to confirm nothing was missed.
5. **Profile Service (follow/unfollow).** Small, self-contained, and a
   dependency of the article feed (step 6) and of D2's `follow`/
   `unfollow` audit actions.
6. **Article Service (CRUD, listing, feed) + Tag Service.** The core of
   the API surface and a dependency of Comment Service, Favorite
   Service, and Revision Store.
7. **Revision Store, wired into Article Service's update path.** Build
   immediately after Article Service's update path exists, while the
   transaction boundary from step 6 is still fresh context — retrofitting
   transactional snapshot-on-update after other features have been layered
   on top of `PUT /api/articles/:slug` is exactly the kind of change that
   quietly breaks atomicity if done later.
8. **Comment Service, Favorite Service.** Both depend only on Article
   Service existing (to resolve slug → article id) and are otherwise
   independent of each other; build in either order or in parallel.
9. **Audit Recorder + Audit Service, wired across all mutating routes.**
   Unlike the Rate Limiter, this component's correctness depends on
   the full, fixed action/resourceType/resourceId mapping from D2,
   which only exists once every mutating route in the table above is
   built. Doing this last means each call site is added once, against
   its final route signature, instead of being bolted on per-route as
   routes are still being designed and possibly reshaped.
10. **Conformance pass.** Run `spec/hurl/*.hurl` (base suite) and
    `spec/delta-hurl/*.hurl` (D1–D3) together, in that order — base
    suite first because a base-spec regression is cheaper to isolate
    before the delta suite's rate-limit test starts consuming the
    60-mutation budget on top of it. The gate is both suites passing;
    neither is scored above the other.
