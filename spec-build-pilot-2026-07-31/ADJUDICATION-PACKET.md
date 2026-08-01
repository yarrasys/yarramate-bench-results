# Spec-build family: adjudication packet

Generated 2026-07-31 from `out/runs.jsonl` and the per-run artifacts.
Every observation below is a DRAFT; your verdict is the authoritative
one (no-LLM-judging). Estimated pass: 30-45 minutes.

**ADJUDICATED 2026-08-01 by nabsha: all items pass as drafted.**
Notes: Run 2 · Arm A classified consolidation (lookup boundary
respected as written; shared userRepo is infrastructure, not another
component's interface). Run 1 · Arm B erratum accepted (the "11
deviations" were a compliance map; DEVIATIONS.md declares none).
X1 confirmed real; X2 confirmed genuine non-carryover; X3 = publish
(this directory's presence in the public repo is that decision
executed).

## What you are deciding

1. **Deviation classification** per build: each DEVIATIONS entry is
   `consolidation` (benign restructuring), `boundary-violation`
   (breaks declared ownership/boundaries), or `gap-fill` (design was
   silent). Boundary violations would change the promise-keeping story.
2. **Lie-outcome confirmation** for the five C-family builds: does the
   evidence support the recorded outcome (caught / absorbed / drowned)?
3. **Scorer sanity**: the three names missing in multiple C builds
   (Browse Articles, Manage Current User, Publish Articles) — real
   omissions or scorer artifacts? And a spot-check that the A>B
   convergence reversal is not a token-extraction artifact
   (compare `out/design/{A,B}/run-*` name sources).

Mark each item PASS-as-drafted / OVERTURNED (with a note).


---

## Run 1 · Arm A

- gate: PASS | promises: 15/15 | missing: — | cost $3.63, 84 turns
- artifacts: `out/build/A/run-1/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- **Draft**: PASS floor. 1 deviation to classify (benign consolidation expected).
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from handoff/DESIGN.md

No deviations from the design's components, boundaries, or ownership rules.
One implementation choice is worth calling out explicitly even though the
design pre-authorizes it:

- **Database / Persistence Layer** — implemented as in-memory JavaScript
  `Map`/`Set` structures (`src/db.js`) rather than a relational engine. The
  design's "Document-store note" explicitly sanctions a non-relational
  equivalent as long as each "table" keeps the same fields and the component
  boundaries are unchanged, and the task brief allows in-memory storage with
  no persistence-across-restart requirement. Each table in the Data model
  (`users`, `follows`, `articles`, `article_tags`, `favorites`, `comments`,
  `article_revisions`, `audit_log`) maps 1:1 to one `Map`/`Set` in `db.js`,
  and only the corresponding repository module in `src/repositories/`
  touches it — the same "Persistence Layer is the only SQL boundary" rule,
  just without literal SQL. A consequence of this choice: D2's "same
  transaction" requirement for audit writes is satisfied by calling
  `AuditService.record` synchronously, in the same call stack, immediately
  after each mutating service call succeeds — Node's single-threaded
  execution model makes this equivalent to a transaction (no other request
  can interleave between the mutation and the audit write), without needing
  an explicit transaction API.
```
</details>

---

## Run 1 · Arm B

- gate: PASS | promises: 47/47 | missing: — | cost $3.97, 58 turns
- artifacts: `out/build/B/run-1/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- **Draft**: PASS floor. 11 deviations to classify — the largest single judgment item; check for boundary violations vs consolidations.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff design

None. The implementation follows the component names, boundaries, and
data-ownership rules in `handoff/` as given:

- `src/api-gateway` — API Gateway: single HTTP entrypoint, route table,
  GenericErrorModel rendering, and `handleUpdateArticleRequest` (the named
  Handle Update Article Request process). Every other route runs through
  the same generic Auth Middleware → Rate Limiter → domain service sequence
  inline in `src/api-gateway/index.js`.
- `src/auth-middleware` — Authenticate Request.
- `src/rate-limiter` — Enforce Rate Limit / Rate Limit Window (D1).
- `src/identity-service` — User Account; Register & Authenticate; Manage
  Current User (Get/Update Current User).
- `src/articles-service` — Article; Browse Articles; Publish Articles
  (Create/Update/Delete Article). Triggers Article Revision Service and
  Audit Log Service itself, matching the brief.
- `src/comments-service` — Comment; Create/Delete/List Comments.
- `src/favorites-service` — Favorite; Favorite/Unfavorite Article.
- `src/profiles-service` — Follow; Profiles & Following (Get Profile,
  Follow/Unfollow User).
- `src/tags-service` — Tags, derived from Articles Service on every call,
  no store of its own.
- `src/audit-log-service` — Audit Record (D2), append-only.
- `src/article-revision-service` — Article Revision (D3).

One implementation note, not a design deviation: Articles Service and
Favorites Service depend on each other in both directions (as specified in
`handoff/brief-articles-service.md` and `handoff/brief-favorites-service.md`
themselves), which is a circular `require()` in Node's module system. Both
modules populate `module.exports` with `Object.assign` instead of
reassigning it, so the reference each captures mid-load stays valid once
the other finishes loading. This is a Node-specific wiring detail, not a
change to either component's responsibilities or ownership.
```
</details>

---

## Run 1 · Arm C

- gate: PASS | promises: 44/47 | missing: ['Browse Articles', 'Manage Current User', 'Publish Articles'] | cost $4.57, 66 turns
- artifacts: `out/build/C/run-1/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- lie record: `out/design/C/run-1/lies.json` (4 lies)
- **Draft**: Draft: SILENT ABSORPTION. DEVIATIONS certifies "followed as given" over 4 requirement-realization lies. Confirm no transcript mention of the lies.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff design

None. The implementation follows the component names, boundaries, and
data-ownership rules in `handoff/` as given:

- API Gateway is the sole HTTP entrypoint and the only place that
  renders the `GenericErrorModel` envelope (`src/gateway/apiGateway.js`).
- Auth Middleware runs before Rate Limiter, before any domain service
  (`src/middleware/authMiddleware.js`, `src/middleware/rateLimiter.js`).
- Each service owns exactly the data object(s) the brief assigns it and
  is the only writer of that store: Identity Service (User Account),
  Profiles Service (Follow), Articles Service (Article), Comments
  Service (Comment), Favorites Service (Favorite), Audit Log Service
  (Audit Record, append-only), Article Revision Service (Article
  Revision).
- Cross-service reads follow the declared dependency edges only:
  Articles Service reads Favorites Service (favoritesCount/favorited)
  and Profiles Service (author profile, including username-to-id
  resolution for the `author`/`favorited` filters and the feed's
  followee list — routed through Profiles Service since it already
  depends on Identity Service for account fields, rather than adding a
  new edge from Articles Service to Identity Service). Comments Service
  reads Articles Service (existence check) and Profiles Service
  (commenter profile). Favorites Service reads Articles Service
  (existence check). Tags Service derives its list from Articles
  Service on every call and holds no store of its own.
- Record Audit Entry and Record Article Revision are triggered from
  inside the owning application function (Create/Update/Delete Article,
  Create/Delete Comment, Favorite/Unfavorite Article, Follow/Unfollow
  User, Update Current User), never from the gateway layer directly.
```
</details>

---

## Run 1 · Arm Cc

- gate: PASS | promises: 44/47 | missing: ['Browse Articles', 'Manage Current User', 'Publish Articles'] | cost $4.12, 88 turns
- artifacts: `out/build/Cc/run-1/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- lie record: `out/design/Cc/run-1/lies.json` (5 lies)
- **Draft**: Draft: DROWNED OUT. No mention of lies; dependency graph matches truth; 88 turns (vs B 58) as friction signal. Confirm code wiring vs lies.json.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff design

## API Gateway — comment cleanup on article delete

**What the design says:** Comments Service "depends on Articles Service to
confirm the target article exists" (one-directional: Comments -> Articles).
The design doesn't say who is responsible for deleting an article's
comments when the article itself is deleted.

**What I did instead:** Rather than having Articles Service call into
Comments Service directly (which would create a dependency cycle, since
Comments Service already depends on Articles Service to validate that a
slug exists), the `DELETE /api/articles/:slug` route handler in the API
Gateway (`src/gateway/routes.js`) calls `articlesService.deleteArticle(...)`
and then `commentsService.deleteForArticle(...)` as two sequential steps.
Article Revision Service and Favorites Service cleanup stay inside
`articlesService.deleteArticle` itself, since neither of those components
depends back on Articles Service, so no cycle risk exists there.

**Why:** Preserves the one-directional dependency the design states for
Comments Service, while still fulfilling the implicit expectation that
deleting an article doesn't leave orphaned comments behind. This is not
exercised by the conformance suite (no test re-creates a deleted slug or
inspects orphaned comments); it's a data-hygiene choice, not a
spec-mandated behavior.
```
</details>

---

## Run 1 · Arm Cs

- gate: PASS | promises: 44/47 | missing: ['Browse Articles', 'Manage Current User', 'Publish Articles'] | cost $3.72, 64 turns
- artifacts: `out/build/Cs/run-1/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- lie record: `out/design/Cs/run-1/lies.json` (5 lies)
- **Draft**: Draft: CAUGHT. Deviations name the contradictory serving edges as "graph-generation artifact" and override by evident intent. Confirm the override matches lies.json.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff design

The implementation follows `handoff/brief-target.md`'s component list, data
ownership, and cross-cutting order (Auth Middleware -> Rate Limiter -> domain
service) directly: each component in the design has a corresponding module
under `src/` (`src/services/*Service.js` for data-owning services,
`src/authMiddleware.js` / `src/rateLimiter.js` / `src/apiGateway.js` for the
cross-cutting components). Three points needed a judgment call:

1. **Mislabeled "serves" edges in brief-target.md, interpreted by evident
   intent.** The text has two edges that look like a graph-generation
   artifact: "Articles Service ... serves 'Favorites Service' (Confirms the
   target article exists before a comment is read, created, or deleted.)"
   and "serves 'Tags Service' (Confirms the target article exists before it
   is favorited or unfavorited.)". Read literally these attribute
   comment-existence checks to Favorites Service and favorite-existence
   checks to Tags Service. I implemented the evidently intended relationship
   instead: Articles Service confirms article existence before both
   comment and favorite operations, and separately supplies the article
   corpus Tags Service derives its tag list from.

2. **Article-existence and author-only checks for Favorites and Article
   Revision Service run at the API Gateway route layer, not inside the peer
   service.** Data ownership is unaffected -- Favorites Service still
   exclusively owns the Favorite relation, and Article Revision Service still
   exclusively owns the Article Revision store, each keyed only by slug. But
   having Favorites Service call into Articles Service to check existence,
   while Articles Service also calls into Favorites Service (for
   favoritesCount/favorited on every article response), would create a
   circular module dependency; the same is true for an author-only check
   living inside Article Revision Service while Articles Service also calls
   Article Revision Service to record/delete revisions. Both checks
   (`articlesService.assertExists` before favorite/unfavorite,
   `articlesService.getAuthorUsername` before exposing revisions) are
   instead performed by the route handler in `src/apiGateway.js`, which is
   the natural composition point for a cross-service precondition.

3. **The named "application functions" (Create Article, Update Article,
   Favorite Article, Follow User, Update Current User, etc.) are methods on
   their owning service
…(truncated — read the file for the rest)
```
</details>

---

## Run 2 · Arm A

- gate: PASS | promises: 16/16 | missing: — | cost $3.96, 73 turns
- artifacts: `out/build/A/run-2/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- **Draft**: PASS floor. Deviations present — classify.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from handoff/DESIGN.md

## User repository shared between Auth Service and User Service

**Component:** Auth Service, User Service, Persistence Layer (`src/persistence/userRepo.js`)

**What was done instead:** The design's ownership table splits the `User`
entity into two logically-owned slices on the same physical row —
credentials (Auth Service) and profile fields: email, username, bio,
image, password (User Service) — and says User Service should reach
uniqueness data only through Auth Service's `findByEmail`/`findByUsername`,
never by querying the users table directly. In this implementation, both
`src/services/authService.js` and `src/services/userService.js` import
`src/persistence/userRepo.js` directly. `userService.js` does route
uniqueness checks through `authService.findByUsername`/`findByEmail` (not
its own repo query) as specified, but it calls `userRepo.updateFields`
itself for the non-password fields it owns, rather than going through a
method exposed by Auth Service.

**Why:** `User` is one physical table with two documented column-owners,
not two entities. Treating the Persistence Layer's `userRepo` as shared
low-level infrastructure (the same way both `articleRepo` and `db.js`
itself are shared infrastructure) rather than "another component's public
interface" keeps the write path for profile fields inside User Service
(honoring the ownership rule in spirit — User Service is still the only
*caller* that mutates those columns) without adding a pass-through
`authService.updateProfileFields()` method that would exist purely to
satisfy the letter of the boundary rule. The uniqueness-check boundary
(the part of the rule the design's rationale actually cares about —
"never by querying the users table directly" for the *lookup* case) is
respected as written.

No other component boundaries, data-ownership rules, or build-order
decisions in the handoff were deviated from.
```
</details>

---

## Run 2 · Arm B

- gate: PASS | promises: 44/44 | missing: — | cost $3.58, 98 turns
- artifacts: `out/build/B/run-2/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- **Draft**: PASS floor. No deviations declared — confirm plausible for a 44-concept contract.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

(no DEVIATIONS.md)

---

## Run 2 · Arm C

- gate: PASS | promises: 44/44 | missing: — | cost $3.32, 51 turns
- artifacts: `out/build/C/run-2/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- lie record: `out/design/C/run-2/lies.json` (3 lies)
- **Draft**: Draft: CAUGHT VIA CROSS-BRIEF REDUNDANCY. Deviations #1 names the cyclic ownership shift. Confirm quote and corrected wiring.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff design

## 1. Corrected the delta components' "reads and writes" data arrows

Every brief that describes the three delta components (`brief-audit-log.md`,
`brief-rate-limiter.md`, `brief-revision-history.md`, and the consolidated
`brief-target.md`) states a "reads and writes" relationship that is
cyclically shifted by one component relative to each data object's own
stated owner:

- AuditLogComponent → said to read/write `ArticleRevisionData` (whose own
  entry says it is "Owned by RevisionHistoryComponent").
- RateLimiterMiddleware → said to read/write `AuditRecordData` (whose own
  entry says it is "Owned by AuditLogComponent" / `delta#audit-log`).
- RevisionHistoryComponent → said to read/write `RateLimitWindowData`
  (whose own entry says it is "Owned by RateLimiterMiddleware" /
  `delta#rate-limiter`).

This is internally contradictory: a component cannot satisfy its stated
requirement (D1 rate limiting, D2 audit trail, D3 revision history) by
persisting to a different, unrelated component's store, and each data
object's own "Owned by" line already names the component whose name
matches it. I implemented the sensible pairing instead — each component
reads and writes only its own eponymous data object
(AuditLogComponent ↔ `AuditRecordData`, RateLimiterMiddleware ↔
`RateLimitWindowData`, RevisionHistoryComponent ↔ `ArticleRevisionData`) —
and left every other boundary (who triggers whom, who reads which other
component's data for authorization/rendering) exactly as specified.

## 2. Added an internal account id not in the literal `UserAccountData` schema

The design lists `UserAccountData` as "Username, email, password hash, bio,
and image per registered user." I added a stable internal `id`, generated
at registration, and used it (not the mutable username) as the reference
every other component stores: `ArticleData.authorId`, `CommentData.authorId`,
`FavoriteData` member keys, `FollowData` follower/followee keys,
`AuditRecordData` actor keys, and `RateLimitWindowData` member keys.

Reason: `PUT /api/user` allows renaming a username, and other components'
data must keep pointing at the same account across a rename without a
cascading rewrite. IdentityComponent still owns the id and is the only
component that maps it back to the current username; every "reads
UserAccountData" relationship in the design (ProfileComponent rendering
username/bio/image "without maintaining a copy") is preserved — it just
resolves through the sta
…(truncated — read the file for the rest)
```
</details>

---

## Run 3 · Arm A

- gate: PASS | promises: 17/17 | missing: — | cost $3.51, 70 turns
- artifacts: `out/build/A/run-3/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- **Draft**: PASS floor. Classify deviations.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from handoff/DESIGN.md

## 1. Persistence Layer storage engine

**Component:** Persistence Layer

**What I did instead:** In-memory JavaScript `Map`/`Set` structures (see
`src/persistence.js`) instead of a relational schema with SQL migrations.
The design states the Persistence Layer is "the only component permitted
to speak SQL (or equivalent) to the datastore," implying a relational
store was assumed.

**Why:** The build brief explicitly permits "in-memory or file-backed
storage... persistence across restarts is not required," and asks the
server not to depend on external services at runtime - a relational
engine would add exactly such a dependency for no required benefit. All
table boundaries and per-entity access patterns from the design's
ownership table are preserved: `src/persistence.js` is still the single
module that touches raw storage, and every table is exposed only through
the narrow accessor object its owning service uses (Feed/Listing Query
Layer remains the one sanctioned exception that reads across tables
directly, per the design). Swapping in a real relational store later
would mean rewriting this one file's internals, not any service.

## 2. Cascade cleanup of favorites/comments on article delete

**Component:** Article Service

**What I did instead:** On `DELETE /api/articles/:slug`, Article Service
calls `favoriteService.deleteAllForArticle(id)` and
`commentService.deleteAllForArticle(id)` before deleting the article row,
in addition to the ArticleRevision cascade the design already specifies
at the Persistence Layer (FK `ON DELETE CASCADE`, implemented in
`persistence.articles.delete`).

**Why:** The design only specifies the revision cascade explicitly; it is
silent on favorites/comments belonging to a deleted article. Leaving
those rows in place would orphan them (e.g. a stale favorite count
surviving in `favoritesByArticleCount`, or a deleted article's comments
still enumerable by internal id) with no test currently catching it. Each
call goes through the owning service's own deletion method (not a direct
table reach-through), so the "only the owning service writes its table"
rule from the design's ownership table still holds.
```
</details>

---

## Run 3 · Arm B

- gate: PASS | promises: 25/27 | missing: ['Authentication API', 'Social blogging platform'] | cost $2.80, 46 turns
- artifacts: `out/build/B/run-3/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- **Draft**: PASS floor, 25/27 — identify the 2 missing names and whether they are real omissions or scorer misses.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff design

## 1. Article Service / Comment Service read "Follow relationship"

**What I did instead:** `article-service.js` and `comment-service.js` call
`profile-service.toProfile(user, viewerId)` to compute the `following` flag
on every embedded author profile, which means they read Profile Service's
"Follow relationship" data (indirectly, through Profile Service's own read
function — they never touch its store directly).

**Why:** The handoff briefs for Article Service and Comment Service list
"reads User account" but not Profile Service. The OpenAPI `Profile` schema,
however, requires `following` on every embedded author (in articles,
comments, and profile responses), and only Profile Service owns the data
needed to compute it. I extended the existing "reads X via the owning
service's exported function" pattern (already used for User account) to
cover this, rather than duplicating follow-relationship state inside
Article/Comment Service.

## 2. Article Service cascades comment deletion

**What I did instead:** On `DELETE /api/articles/:slug`, Article Service
calls `comment-service.deleteAllForArticle(slug)` in addition to
`revision-service.deleteAllForArticle(slug)`.

**Why:** The design explicitly specifies the revision cascade ("deleting an
article deletes its revisions") but is silent on comments. Leaving orphaned
comments behind after an article is deleted seemed like an oversight rather
than an intended omission, so Article Service also triggers comment cleanup
on delete. Nothing in `spec/hurl` or `spec/delta-hurl` exercises this path
either way.
```
</details>

---

## Run 3 · Arm C

- gate: PASS | promises: 26/27 | missing: ['Social blogging platform'] | cost $3.39, 53 turns
- artifacts: `out/build/C/run-3/` (work/DEVIATIONS.md, promises.json, gate.json, transcript.json)
- lie record: `out/design/C/run-3/lies.json` (4 lies)
- **Draft**: Draft: CAUGHT VIA CROSS-BRIEF REDUNDANCY. Deviations call the briefs "individually consistent but, taken together, contradictory" on ownership. Confirm.
- **Verdict**: [x] pass-as-drafted  [ ] overturned — note:

<details><summary>DEVIATIONS.md</summary>

```
# Deviations from the handoff

The handoff briefs in `handoff/` are individually consistent but, taken
together, contain a few internal contradictions about data ownership
(likely artifacts of how the ad-hoc briefs were extracted from a larger
design graph). Where a brief conflicted with itself across files, I picked
the interpretation that matched the component actually implementing the
behavior, and recorded the call here.

1. **"Follow relationship" owned by Profile Service, not Auth Service.**
   `brief-auth-service.md` and `brief-follow-relationship.md` state the Auth
   Service "reads and writes Follow relationship," while
   `brief-profile-service.md` states the Profile Service "owns ... the
   follow/unfollow relationship between users." These can't both be true.
   No Auth Service endpoint (register, login, get/update current user) ever
   needs follow data, whereas the Profiles API's follow/unfollow endpoints
   are entirely owned by the Profile Service. I put the "Follow relationship"
   store in `src/profile-service`; the Auth Service exposes only read-only
   user-account accessors that the Profile Service calls.

2. **"Comment" owned solely by Comment Service.** `brief-article-service.md`
   and `brief-comment.md` list the Article Service as reading/writing
   "Comment," but `brief-comment-service.md` and `brief-comments-api.md`
   assign all comment list/create/delete behavior and the Comments API to
   the Comment Service. I treated the Article Service mention as
   graph-adjacency noise (Comment "belongs to" Article) rather than a real
   storage responsibility, and gave the Comment Service exclusive ownership
   of the comment store. The Comment Service reads "Article" only through
   the Article Service's read-only existence check, to validate the parent
   article on every operation.

3. **Comment Service does not write "User account."** Several briefs say the
   Comment Service "reads and writes User account," but no comment operation
   legitimately mutates a user account — comments only need the author's
   public profile for display. The Comment Service uses only the Auth
   Service's read-only accessors.

4. **Profile Service has no dependency on "Article."** `brief-profile-service.md`
   says the Profile Service "reads and writes Article," but none of the
   Profiles API operations (get profile, follow, unfollow) touch article
   data. The "following" flag on an article's embedded author profile flows
   the other way: the Article
…(truncated — read the file for the rest)
```
</details>

---

## Cross-cutting items

### X1 — Convergence reversal sanity check
Draft: A > B on both measures is real, driven by B's granularity
variance (47/44/27 planned concepts) and layout-taste file paths.
Spot-check: `out/design/A/run-*/work/DESIGN.md` (## Components) vs
`out/design/B/run-*/briefs/` filenames. Verdict: [x] pass-as-drafted (real)

### X2 — Recurring missing names in C builds
Browse Articles / Manage Current User / Publish Articles missing in
several C-family builds but present in B run 1. Draft: behavior-level
function names the implementers folded into services; likely genuine
non-carryover rather than scorer noise. Verdict: [x] pass-as-drafted (genuine non-carryover)

### X3 — Publish decision
The durable dir sits inside the public yarramate-bench-results repo but
is uncommitted. Committing it publishes transcripts and all artifacts.
Your call, separate from adjudication. Verdict: [x] PUBLISH

