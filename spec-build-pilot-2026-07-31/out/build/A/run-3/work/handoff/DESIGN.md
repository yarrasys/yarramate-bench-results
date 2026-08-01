# Conduit Backend — Design Document

This document defines the architecture for a backend implementation of the
RealWorld/Conduit API, pinned spec (`spec/openapi.yml`) plus the three
delta requirements in `spec/SPEC-DELTA.md`: per-user rate limiting on
mutations (D1), an audit log (D2), and article revision history (D3).

The document is the only channel between design and implementation.
Component names below are a contract: build exactly these units, with
these boundaries, and no others layered in ad hoc.

## Components

- **HTTP Router** — maps method+path to a handler; owns route table, path/query parameter parsing, and request-body JSON parsing.
- **Auth Middleware** — extracts and verifies the `Authorization: Token <jwt>` header, resolves it to a user id, and attaches it to request context; lets unauthenticated requests through for public endpoints.
- **Rate Limit Middleware** — enforces D1: counts mutating requests (POST/PUT/DELETE) per authenticated user in a rolling 60s window and returns 429 before the request reaches a handler.
- **Audit Middleware** — enforces D2: after a mutating handler completes successfully, writes one audit record; runs after the handler, not before, so failures are never recorded.
- **Error Envelope Formatter** — converts internal errors (validation, not-found, forbidden, conflict) into the spec's `{ "errors": { "<key>": ["<msg>"] } }` shape with the correct HTTP status.
- **Auth Service** — registration, login, password hashing/verification, JWT issuance and verification. Owns the signing secret.
- **User Service** — current-user read/update (`GET /api/user`, `PUT /api/user`); owns username/email/bio/image/password mutation rules (uniqueness, format).
- **Profile Service** — public profile view and the follow/unfollow relationship.
- **Article Service** — article CRUD, slug generation/uniqueness, tag association; on update, delegates the pre-update snapshot to Revision Service before applying changes.
- **Favorite Service** — favorite/unfavorite an article; owns the favorites join and `favoritesCount`.
- **Comment Service** — comment CRUD scoped to an article; owns comment authorship checks.
- **Tag Service** — distinct tag listing across all articles.
- **Revision Service** — enforces D3: on every article update, stores the pre-update `(title, description, body, revisedAt)` as an immutable revision; serves `GET /api/articles/:slug/revisions`; deletes revisions when the parent article is deleted.
- **Audit Log Service** — enforces D2: appends audit records and serves `GET /api/audit` scoped to the caller, paginated, newest first.
- **Rate Limiter Store** — the counting primitive behind Rate Limit Middleware: per-user sliding-window counters with expiry. A distinct component from the middleware so the counting algorithm and storage can be swapped without touching request handling.
- **Persistence Layer** — the schema, migrations, and query/repository code for every entity below; the only component permitted to speak SQL (or equivalent) to the datastore.
- **Feed/Listing Query Layer** — builds the filtered, paginated, auth-aware queries behind `GET /api/articles`, `GET /api/articles/feed`, and comment/tag listings; separated from Article Service because these are read-optimized, cross-entity joins (author, favorited-by-viewer, tags) rather than single-entity CRUD.

## Boundaries and data ownership

Each service owns one or more tables in the Persistence Layer and is the
only component that writes to them. Other components read through the
service's interface, never through direct repository access, so
invariants (uniqueness, ownership checks, cascades) live in exactly one
place.

| Component | Owns | Written by | Read by |
| --- | --- | --- | --- |
| Auth Service | `users.password_hash`, JWT secret | Auth Service only | Auth Middleware (verify), User Service (delegates password change) |
| User Service | `users` (profile fields: username, email, bio, image) | User Service only | Profile Service, Article Service (author embed), Comment Service (author embed), Auth Service (login lookup) |
| Profile Service | `follows` | Profile Service only | Feed/Listing Query Layer (feed = followed authors), Article/Comment Service (`following` flag on embedded author) |
| Article Service | `articles`, `article_tags` | Article Service only | Favorite Service, Comment Service, Revision Service, Feed/Listing Query Layer, Audit Log Service (resourceId only, via event) |
| Favorite Service | `favorites` | Favorite Service only | Article Service (`favorited`/`favoritesCount` embed), Feed/Listing Query Layer |
| Comment Service | `comments` | Comment Service only | — |
| Tag Service | reads `article_tags` (no owned table beyond that) | Article Service (writes on create/update) | Tag Service (read-only aggregation) |
| Revision Service | `article_revisions` | Revision Service only, invoked by Article Service | Revision Service (its own GET endpoint) |
| Audit Log Service | `audit_log` | Audit Log Service only, invoked by Audit Middleware | Audit Log Service (its own GET endpoint) |
| Rate Limiter Store | rate-limit counters (in-memory or cache, not the relational store) | Rate Limit Middleware only | Rate Limit Middleware only |

Rules that follow from this table:

- No service reaches into another service's tables. Article Service does
  not query `favorites` directly to compute `favoritesCount`; it asks
  Favorite Service for the count when assembling an `Article` DTO (or the
  Feed/Listing Query Layer performs the join explicitly for list views —
  see below).
- The **Feed/Listing Query Layer** is the one sanctioned exception to
  "services own their joins": listing endpoints need `articles` joined
  with `users`, `follows`, `favorites`, and `article_tags` in a single
  query for pagination correctness (`articlesCount` must reflect the
  filtered set, not be computed by stitching per-entity service calls).
  It reads across tables directly through the Persistence Layer, but it
  never writes.
- **Audit Middleware** and **Rate Limit Middleware** never touch domain
  tables (`articles`, `users`, etc.). They only see: the resolved user
  id, the route's declared `(action, resourceType)` metadata, the HTTP
  method, and — for audit — the resourceId extracted from the response
  body or path after the handler succeeds. This keeps D1/D2 fully
  decoupled from domain logic: adding a new mutating endpoint means
  declaring its audit metadata on the route, not editing Audit Log
  Service.
- **Revision Service** is invoked synchronously and in the same
  transaction as Article Service's update, so a snapshot is never lost
  to a crash between "read old state" and "write new state." It is a
  separate component (not inlined into Article Service) because it has
  its own read endpoint, its own retention rule (cascade delete), and a
  narrower contract (accepts an article snapshot, returns nothing) that
  should not grow Article Service's surface.

## Data model

Entities, fields, and relationships (types are illustrative; the
Persistence Layer chooses concrete column types):

**User**
- `id` (pk), `username` (unique), `email` (unique), `password_hash`,
  `bio` (nullable), `image` (nullable), `created_at`
- 1:N → Article (as author), Comment (as author)
- M:N → User via Follow (follower/followee)
- M:N → Article via Favorite

**Follow**
- `follower_id` (fk User), `followee_id` (fk User)
- composite unique key `(follower_id, followee_id)`; no independent id needed

**Article**
- `id` (pk, internal), `slug` (unique, derived from title + disambiguator),
  `title`, `description`, `body`, `author_id` (fk User), `created_at`,
  `updated_at`
- 1:N → Comment, ArticleRevision
- M:N → Tag via ArticleTag
- M:N → User via Favorite

**Tag**
- `id` (pk), `name` (unique)
- M:N → Article via ArticleTag (junction: `article_id`, `tag_id`)

**Favorite**
- `user_id` (fk User), `article_id` (fk Article)
- composite unique key `(user_id, article_id)`; existence = "favorited";
  `favoritesCount` = count of rows per article

**Comment**
- `id` (pk, integer — spec requires numeric id), `article_id` (fk
  Article), `author_id` (fk User), `body`, `created_at`, `updated_at`

**ArticleRevision** (D3)
- `id` (pk), `article_id` (fk Article, cascade delete), `title`,
  `description`, `body`, `revised_at`
- Represents the state an update *replaced*, not the new state.
  Populated by copying the article's pre-update row before applying the
  `UPDATE`. Ordered by `revised_at DESC` for the list endpoint.

**AuditRecord** (D2)
- `id` (pk), `user_id` (fk User, the actor — also the only filter for
  reads), `action` (enum: `create`, `update`, `delete`, `favorite`,
  `unfavorite`, `follow`, `unfollow` — fixed by the D2 table, not
  freeform), `resource_type` (enum: `article`, `comment`, `profile`,
  `user`), `resource_id` (string — holds a slug, comment id, or
  username depending on `resource_type`), `created_at`
- Append-only: no update or delete path exists for this entity outside
  cascade-free retention (records are never pruned in this design).

**RateLimitCounter** (D1 — not necessarily relational)
- keyed by `user_id`, holding either a timestamped request log or a
  fixed-window/sliding-window counter with a TTL. Ephemeral: acceptable
  to lose on process restart since the spec only requires the window to
  behave correctly while the process runs. Kept out of the relational
  data model deliberately — see Cross-cutting concerns.

Relationship summary:

```
User 1──N Article        (author)
User N──N User            (Follow: follower/followee)
User N──N Article         (Favorite)
Article 1──N Comment
Article 1──N ArticleRevision
Article N──N Tag          (ArticleTag)
User 1──N AuditRecord
User 1──N Comment         (author)
```

## Cross-cutting concerns

**D1 — Rate limiting.** Implemented as HTTP middleware, positioned
*after* Auth Middleware (it needs the resolved user id) and *before*
routing to a domain handler. The middleware:

1. Passes through immediately if the request is not POST/PUT/DELETE, or
   if there is no authenticated user (register/login are exempt by
   virtue of being unauthenticated at the time this middleware runs).
2. Otherwise asks the Rate Limiter Store: "has this user made ≥60
   mutating requests in the last 60 seconds?" If yes, short-circuits
   with `429` and the exact envelope from D1 (`{"errors":{"rate-limit":
   ["too many mutating requests"]}}`) via the Error Envelope Formatter,
   without invoking the handler.
3. If no, records this request's timestamp against the user and lets
   the request proceed.

The Rate Limiter Store is intentionally isolated from the relational
Persistence Layer: it is a hot, high-write-volume, ephemeral counter,
not durable domain data, and a single-process in-memory map (sliding
log of timestamps per user, pruned lazily) is sufficient for one
instance. If the implementation ever runs multiple instances behind a
load balancer, this store's interface is the seam to swap in a shared
cache (e.g. Redis) — the middleware code does not change, only the
store's implementation. Do not let rate-limit state leak into the
`users` table or any request handler.

**D2 — Audit log.** Implemented as middleware wrapping the handler
invocation, *not* as calls sprinkled inside each service method. Each
mutating route declares static metadata — `action` and `resourceType`
— from the D2 table (e.g. `POST /api/articles` → `create`/`article`).
After the handler runs:

- If the handler raised/returned an error (any non-2xx), skip — no
  audit record.
- If it succeeded, extract `resourceId` (slug, comment id, or username)
  from the response body or the route's path parameters — whichever is
  authoritative for that route — and call Audit Log Service to append a
  record with `(actor = current user, action, resourceType,
  resourceId, timestamp = now)`.

This keeps every domain service ignorant of auditing; a new mutating
endpoint is audited correctly by declaring its metadata on the route,
not by remembering to call an audit function inside business logic
(where it's easy to forget on error paths, or double-count on retries).
`GET /api/audit` itself is a normal authenticated read endpoint served
by Audit Log Service, scoped to `user_id = caller`, ordered
`created_at DESC`, paginated via `limit`/`offset` (defaults 20/0) —
same pagination convention as the base spec's article listings, so
implementers reuse one pagination helper rather than inventing a
second convention.

**D3 — Revision history.** Implemented inside Article Service's update
path, in the same database transaction as the update itself — not as
middleware, because it needs the article's pre-update field values,
which only Article Service has loaded at that point, and it must be
transactionally atomic with the update (a crash between snapshot and
write must not silently drop or duplicate a revision). Flow for `PUT
/api/articles/:slug`:

1. Load the current article row.
2. Authorize (author-only — see below).
3. Within one transaction: insert an `ArticleRevision` copying the
   *current* `title`/`description`/`body` with `revised_at = now`, then
   apply the incoming changes to the `Article` row.
4. Commit.

`GET /api/articles/:slug/revisions` is a read endpoint on Revision
Service: requires auth, 403s for any caller other than the article's
author (checked against `Article.author_id`, not against a copy of
authorship state duplicated in Revision Service), returns
`revisions DESC by revised_at` plus `revisionCount`. Deleting an
article cascade-deletes its `ArticleRevision` rows at the database
level (foreign key `ON DELETE CASCADE`), so Article Service's delete
path does not need to explicitly clean up revisions.

**Interaction between the three.** All three are triggered by the same
mutating-request lifecycle but attach at different points and must
compose in this order for a single request:

```
Router → Auth Middleware → Rate Limit Middleware → Handler → Audit Middleware → Response
                                                        │
                                        (Article update handler internally
                                         calls Revision Service pre-write)
```

Rate limiting is checked *before* the handler runs (it can reject
before any work happens). Auditing wraps the handler and fires *after*
success. Revisioning is *inside* the handler, not middleware, because
it needs domain data the middleware layer doesn't have. Getting this
ordering wrong is the most likely source of subtle bugs: e.g. if audit
fired before the handler, failed requests would be logged; if rate
limiting ran after the handler, the 61st request would do real work
before being rejected.

**Error handling.** All three concerns report errors through the same
Error Envelope Formatter used by domain validation, so `429` and `403`
responses are indistinguishable in shape from any other spec error —
same `{"errors": {...}}` envelope, just a different key and status.

**Authentication.** JWT verification lives solely in Auth Middleware;
no other component parses or validates the token. Handlers receive an
already-resolved `current_user_id` (or `null` for optional-auth
routes) from request context.

## Build order

1. **Persistence Layer + Data model** — schema and migrations for all
   entities in the Data Model section, including `article_revisions`
   and `audit_log` from day one (retrofitting these onto a live schema
   later is strictly more work than including them up front, and they
   don't depend on anything else existing).
2. **Auth Service + Auth Middleware** — nothing else can be
   authenticated, tested, or authorized without this. Includes JWT
   issuance/verification and the register/login endpoints.
3. **Error Envelope Formatter** — build once, early, so every
   subsequent component reports errors consistently instead of each
   service inventing its own shape that gets reconciled later.
4. **User Service + Profile Service** — smallest domain slice with no
   dependents yet (`GET/PUT /api/user`, profiles, follow/unfollow).
   Exercises the auth+error path end to end before articles add
   complexity.
5. **Article Service (CRUD, without revisions yet) + Tag Service** —
   the core resource everything else hangs off. Build create/read/
   update/delete and slug generation first; defer the revision-snapshot
   step (item 8) so article CRUD can be validated against the base hurl
   suite in isolation.
6. **Favorite Service + Comment Service** — depend on Article Service
   existing (favorites reference articles; comments are scoped to an
   article) but are otherwise independent of each other. Build in
   parallel if two engineers are available.
7. **Feed/Listing Query Layer** — depends on Article, Favorite, and
   Profile (follow) all being in place, since list views join across
   all of them. Building this last among the "base spec" components
   avoids re-deriving the join every time an upstream service's shape
   changes.
8. **Checkpoint: run `spec/hurl/*.hurl`.** The base spec should be
   fully conformant before any delta component is added — this isolates
   delta-related regressions from base-spec bugs when the delta suite
   runs later.
9. **Revision Service, wired into Article Service's update path (D3)**
   — added now that Article Service is stable, so the revision-snapshot
   step is inserted into a known-good update flow rather than being
   built alongside a moving target.
10. **Rate Limit Middleware + Rate Limiter Store (D1)** — independent of
    domain logic; can be built any time after Auth Middleware exists,
    but placed after the base spec is green so a misbehaving limiter
    can't be confused with a base-spec failure during that checkpoint.
11. **Audit Middleware + Audit Log Service (D2)** — built last because
    it needs the final set of mutating routes (including
    `PUT /api/user`, follow/unfollow, favorite/unfavorite, comments) to
    exist and be stable so route metadata (`action`/`resourceType`) is
    declared once, correctly, rather than updated piecemeal as routes
    are added.
12. **Checkpoint: run `spec/delta-hurl/*.hurl`, then both suites
    together.** Conformance gate is both suites passing; run them
    together at the end to catch interaction bugs (e.g. a rate-limited
    request that still produces a phantom audit record if middleware
    ordering was implemented incorrectly).

Rationale for this ordering: dependencies flow strictly downward (data
model → auth → domain services → cross-cutting concerns), and the two
checkpoints (base spec green, then delta green) give implementers a
clear signal for whether a new failure is a regression in core
behavior or a delta-specific bug, rather than debugging both classes of
failure simultaneously.
