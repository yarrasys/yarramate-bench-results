# Conduit backend — implementation target

Every component, service, and data object implementers must build: the four base-spec domain services, the API Gateway that fronts them, and the three SPEC-DELTA obligations (rate limiting, audit log, revision history) as their own named components.

## The pieces

You are building "API Gateway", an application component. The single HTTP entrypoint for every /api request. Verifies the bearer token when present and routes to the owning domain service. For mutating requests it brackets dispatch with the Rate Limiter (delta#rate-limiter) beforehand and the Audit Log Service (delta#audit-log-service) after success, so no domain service reimplements either cross-cutting concern itself. It is assigned to "Route request".

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them. It comprises "Article revision" (A revision cannot outlive its article; deleting the article deletes its revisions.).

You are building "Article Service", an application component. Owns article CRUD, the global and feed article listings, tag filtering, and the favorite/unfavorite relationship between a user and an article. On every update, delegates revision capture to the Revision Service (delta#revision-service) before persisting the new state. It reads and writes "Comment" and "Favorite". It reads "User account". It realizes "Articles API".

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags. It realizes "Social blogging platform". It triggers "Record audit entry" (After a mutating request completes successfully, the domain service triggers one audit record. Failed requests never reach this step.). It triggers "Capture revision" (Specifically on PUT /api/articles/:slug, the Article Service triggers revision capture before persisting the new state. No other mutation touches the Revision Service.).

You are building "Auth Service", an application component. Owns user registration, login, credential verification, JWT issuance, and current-user get/update. Owns the user-account record. It reads and writes "Follow relationship". It realizes "Authentication API".

You are building "Authentication API", an application service. Register, login, get current user, update current user. It realizes "Social blogging platform".

You are building "Social blogging platform", a capability. The capability offered to the environment: register/authenticate, publish and manage articles, comment, follow, and favorite — exactly as specified by the pinned Conduit OpenAPI contract.

You are building "Comment", a data object. Body, author, article, createdAt, updatedAt.

You are building "Comment Service", an application component. Owns comments on articles: list, create, delete. It reads "Article" and "User account". It reads and writes "User account". It realizes "Comments API".

You are building "Comments API", an application service. List, create, delete comments on an article. It realizes "Social blogging platform".

You are building "Favorite", a data object. A user-to-article favorite pair; the source of an article's favorited flag and favoritesCount.

You are building "Follow relationship", a data object. A directed follower to followee pair between two user accounts.

You are building "Profile Service", an application component. Owns profile lookup and the follow/unfollow relationship between users. It reads and writes "Article". It reads "User account". It realizes "Profiles API".

You are building "Profiles API", an application service. Get profile, follow, unfollow. It realizes "Social blogging platform".

You are building "Route request", an application function. Resolves an incoming request to its owning domain service and dispatches it, gating mutating requests through the rate limiter first. It triggers "Enforce mutation rate limit" (Every mutating request is gated by the rate limiter before the Gateway dispatches to the owning domain service. GET requests and unauthenticated mutations skip this step entirely.).

You are building "User account", a data object. Username, email, password hash, bio, image.

You are building "Article revision", a data object. One replaced article state: title, description, body, revisedAt. Belongs to exactly one article; deleted when its article is deleted.

You are building "Article Revisions API", an application service. GET /api/articles/:slug/revisions — newest-first list of the article's replaced states, author-only (403 for any other authenticated user).

You are building "Audit Log API", an application service. GET /api/audit — the caller's own audit records, newest first, paginated by limit/offset (defaults 20/0).

You are building "Audit Log Service", an application component. Appends one audit record after every successful mutating request and answers GET /api/audit for the caller's own records. Never invoked for failed or unauthenticated requests. It reads and writes "Audit record". It is assigned to "Record audit entry". It realizes "Audit Log API". Constrained by "motivation#c-audit-append-only" and "motivation#c-audit-own-only".

You are building "Audit record", a data object. One entry: actor (user), action, resourceType, resourceId, timestamp (createdAt). Written once, append-only; application behavior never updates or deletes one.

You are building "Capture revision", an application function. Copies the article's current title, description, and body into a new revision record, timestamped, before the Article Service overwrites them with the update payload.

You are building "Enforce mutation rate limit", an application function. Rejects the current mutating request with 429 if the acting user already has 60 recorded mutation timestamps within the trailing 60 seconds; otherwise records this request's timestamp and lets dispatch continue. It triggers "Articles API" (Continues to the owning domain service once the request is within the caller's rate limit. Articles is shown as the representative path; the same gate applies analogously to every mutating endpoint on Comments, Profiles, and current-user update.).

You are building "Rate limit window", a data object. Per-user rolling window of recent mutation timestamps (or an equivalent counter), scoped to the authenticated user, used only to evaluate the 60-per-60s boundary.

You are building "Rate Limiter", an application component. Cross-cutting middleware invoked by the API Gateway (core#api-gateway) before dispatching any mutating (POST/PUT/DELETE) request from an authenticated user. Tracks each user's mutation timestamps in a rolling 60-second window and rejects the request with 429 once the 60th mutation in the window would be exceeded. Unauthenticated mutations and all GET requests bypass it entirely — the Gateway never invokes it for them. It reads and writes "Rate limit window". It is assigned to "Enforce mutation rate limit". Constrained by "motivation#c-rate-window".

You are building "Record audit entry", an application function. Appends one audit record — actor, action, resourceType, resourceId, timestamp — after a mutating request has completed successfully. The action/resourceType/resourceId triple is fixed per endpoint by SPEC-DELTA's D2 table (for example POST /api/articles -> create/article/slug; POST /api/profiles/:username/follow -> follow/profile/username); it is looked up per endpoint, not inferred generically from the HTTP verb and path.

You are building "Revision Service", an application component. Invoked by the Article Service (core#article-service) on every PUT /api/articles/:slug, before the new state is applied: captures the article's pre-update title, description, and body as one revision. Answers GET /api/articles/:slug/revisions, author-only. It reads and writes "Article revision". It is assigned to "Capture revision". It reads "Article". It realizes "Article Revisions API". Constrained by "motivation#c-revision-author-only" and "motivation#c-revision-immutable".
