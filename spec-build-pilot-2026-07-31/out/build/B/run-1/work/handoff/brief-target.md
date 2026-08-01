# Conduit Backend — Target Architecture

The planned system implementers must build: components, the services and behaviors they provide, the data they own, and the D1/D2/D3 delta mechanics, together with the actors and requirements one hop away from them.

## Why this exists

Requirement "D2 — audit log": "Append one audit record (actor, action, resourceType, resourceId, timestamp) for every successful mutating request listed in SPEC-DELTA.md's D2 table, and only those. Expose GET /api/audit (auth required) returning the caller's own records newest-first, paginated by limit/offset (defaults 20/0)."

Requirement "D1 — per-user mutation rate limit": "Reject the 61st+ mutating (POST/PUT/DELETE) request from the same authenticated user inside any rolling 60-second window with HTTP 429 and the standard error envelope {"errors":{"rate-limit":["too many mutating requests"]}}. GET requests and unauthenticated mutations (register, login) never count toward or trip the limit."

Requirement "D3 — article revision history": "PUT /api/articles/:slug preserves the replaced title/description/body as a revision before applying the update. Expose GET /api/articles/:slug/revisions (auth required, author-only, else 403) returning revisions newest-first with revisionCount; an unedited article returns an empty list and revisionCount 0; deleting the article deletes its revisions."

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "API Gateway", an application component. Single HTTP entrypoint. Routes each request to its owning service, and is the only place that renders the GenericErrorModel envelope for 4xx/5xx responses. Runs Auth Middleware then Rate Limiter ahead of any domain service on every request. It realizes "Implement the pinned OpenAPI surface" (Provides the single conformant entrypoint and error envelope for the whole standard surface.). It is assigned to "Handle Update Article Request" (Receives the request and routes it through Auth Middleware, then Rate Limiter, then Articles Service.).

You are building "Article Revision Service", an application component. D3. Owns the article revision store. Articles Service triggers it once per successful article update with the state being replaced; it never accepts a write except through that trigger. Exposes an article's revisions to its author only. It realizes "D3 — article revision history". It reads and writes "Article Revision". It is assigned to "Record Article Revision" and "Article Revisions".

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Article". It is assigned to "Browse Articles" and "Publish Articles". It serves "Comments Service" (Confirms the target article exists before a comment is read, created, or deleted.). It serves "Favorites Service" (Confirms the target article exists before it is favorited or unfavorited.). It serves "Tags Service" (Supplies the article corpus that Tags Service derives its distinct tag list from.).

You are building "Audit Log Service", an application component. D2. Owns the append-only audit record store. Every other domain component triggers it after a successful mutation; it never accepts a write except through that trigger. Exposes the caller's own records via GET /api/audit. It realizes "D2 — audit log". It reads and writes "Audit Record". It is assigned to "Record Audit Entry" and "Audit Log".

You are building "Auth Middleware", an application component. Validates the "Authorization: Token <jwt>" header and resolves the current user, rejecting missing/invalid tokens on endpoints that require auth. Runs before Rate Limiter and before any domain service. It is assigned to "Authenticate Request". It realizes "Implement the pinned OpenAPI surface" (Implements the Token auth scheme required across every protected standard endpoint.).

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Comment". It is assigned to "Comments".

You are building "Favorites Service", an application component. Favorite/unfavorite an article. Owns the favorite relation (user x article) as its own store, kept separate from the article record so Articles Service always reads it rather than trusting a denormalized counter. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Favorite". It is assigned to "Favorites". It serves "Articles Service" (Supplies favoritesCount and the caller's favorited flag on every article and article-list response.).

You are building "Identity Service", an application component. Registration, login, and the current user's own account (get/update). Owns the user account record. Update Current User is the one mutation this component performs, and it is audited. It realizes "Implement the pinned OpenAPI surface". It reads and writes "User Account". It is assigned to "Manage Current User" and "Register & Authenticate".

You are building "Profiles Service", an application component. Public profile lookup and the follow/unfollow relationship between users. Owns the follow edge; depends on Identity Service's account fields (username, bio, image) to render a profile. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Follow". It is assigned to "Profiles & Following". It serves "Articles Service" (Supplies the embedded author Profile (username, bio, image, following) on every article and article-list response.). It serves "Comments Service" (Supplies the embedded commenter Profile on every comment response.).

You are building "Rate Limiter", an application component. Enforces D1: at most 60 mutating (POST/PUT/DELETE) requests per authenticated user per rolling 60-second window. Only applies once a request has an authenticated user; registration and login pass through untouched. Runs after Auth Middleware and before the domain service. It realizes "D1 — per-user mutation rate limit". It reads and writes "Rate Limit Window". It is assigned to "Enforce Rate Limit".

You are building "Tags Service", an application component. Lists the distinct tags in use. Holds no store of its own; derives the list from Articles Service on every call. It realizes "Implement the pinned OpenAPI surface". It is assigned to "Tags".

You are building "Article", a data object. slug, title, description, body, tagList, author reference, createdAt, updatedAt. Owned by Articles Service. Does not store favoritesCount as a denormalized field — that is read from Favorites Service on every response.

You are building "Article Revision", a data object. The title/description/body an article had immediately before one PUT replaced it, plus revisedAt. Owned by Article Revision Service; deleted together with its article.

You are building "Audit Record", a data object. actor, action, resourceType, resourceId, createdAt for one successful mutation. Append-only: never updated or deleted after being written. Owned by Audit Log Service.

You are building "Comment", a data object. Integer id, body, author reference, article reference, createdAt, updatedAt. Owned by Comments Service.

You are building "Favorite", a data object. A user x article relation recording that a user has favorited an article. Owned by Favorites Service; is the sole source of truth for favoritesCount and the caller's favorited flag.

You are building "Follow", a data object. A directed follower -> followee edge between two user accounts. Owned by Profiles Service.

You are building "Rate Limit Window", a data object. Per-user record of mutating-request timestamps (or count) used to evaluate the rolling 60-second/60-request boundary. Owned by Rate Limiter; holds no domain data, only counters.

You are building "User Account", a data object. username, email, password hash, bio, image. Owned by Identity Service.

You are building "Authenticate Request", an application function. Validates the Authorization: Token header and resolves the current user for any endpoint that requires auth. On failure, short-circuits with 401 before Rate Limiter or any domain service runs. It triggers "Enforce Rate Limit".

You are building "Enforce Rate Limit", an application function. Runs only for an authenticated mutating (POST/PUT/DELETE) request, after Authenticate Request succeeds. Counts against the caller's Rate Limit Window; the 61st request inside a rolling 60 seconds gets 429 with the rate-limit error envelope instead of reaching the domain service. Registration and login never reach this function — they are unauthenticated. It reads and writes "Rate Limit Window". It triggers "Update Article".

You are building "Handle Update Article Request", an application process. The PUT /articles/:slug request lifecycle, chosen to illustrate the full cross-cutting order because it is the one request every delta requirement touches: authentication, then the rate limit, then the update itself, then both the revision and the audit record. It triggers "Authenticate Request".

You are building "Record Article Revision", an application function. Appends one Article Revision capturing the article's title/description/body immediately before Update Article overwrites them. It writes "Article Revision".

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table. It writes "Audit Record".

You are building "Article Revisions", an application service. GET /api/articles/:slug/revisions (D3). Read-only, auth required, author-only. It serves "Registered User" (Author-only in practice — see con-revisions-author-only.).

You are building "Audit Log", an application service. GET /api/audit (D2). Read-only, auth required, returns only the caller's own records. It serves "Registered User".

You are building "Browse Articles", an application service. GET /articles, GET /articles/feed (auth required), GET /articles/:slug. Read-only; never rate-limited or audited. It serves "Registered User". It serves "Anonymous Visitor" (List and get, not feed — feed requires auth.).

You are building "Comments", an application service. GET /articles/:slug/comments (read, auth optional) and POST/DELETE /articles/:slug/comments (write, auth required). The writes are Create Comment and Delete Comment, both audited. It comprises "Create Comment", "Delete Comment" and "List Comments". It serves "Registered User". It serves "Anonymous Visitor" (List only — create/delete require auth.).

You are building "Create Article", an application function. POST /articles. Audited as create/article with resourceId = slug. It triggers "Record Audit Entry" (create / article / <slug>).

You are building "Create Comment", an application function. POST /articles/:slug/comments. Audited as create/comment with resourceId = the new comment's id. It triggers "Record Audit Entry" (create / comment / <comment id>).

You are building "Delete Article", an application function. DELETE /articles/:slug. Audited as delete/article with resourceId = slug. Also deletes the article's revisions. It triggers "Record Audit Entry" (delete / article / <slug>).

You are building "Delete Comment", an application function. DELETE /articles/:slug/comments/:id. Audited as delete/comment with resourceId = the comment's id. It triggers "Record Audit Entry" (delete / comment / <comment id>).

You are building "Favorite Article", an application function. POST /articles/:slug/favorite. Audited as favorite/article with resourceId = slug. It triggers "Record Audit Entry" (favorite / article / <slug>).

You are building "Favorites", an application service. POST/DELETE /articles/:slug/favorite. Favorite Article and Unfavorite Article, both audited. It comprises "Favorite Article" and "Unfavorite Article". It serves "Registered User".

You are building "Follow User", an application function. POST /profiles/:username/follow. Audited as follow/profile with resourceId = username. It triggers "Record Audit Entry" (follow / profile / <username>).

You are building "Get Current User", an application function.

You are building "Get Profile", an application function.

You are building "List Comments", an application function.

You are building "Manage Current User", an application service. GET /user (read) and PUT /user (write). The write is Update Current User, audited as update/user. It comprises "Get Current User" and "Update Current User". It serves "Registered User".

You are building "Profiles & Following", an application service. GET /profiles/:username (read, auth optional) and POST/DELETE /profiles/:username/follow (write, auth required). The writes are Follow User and Unfollow User, both audited. It comprises "Follow User", "Get Profile" and "Unfollow User". It serves "Registered User". It serves "Anonymous Visitor" (Get profile only — follow/unfollow require auth.).

You are building "Publish Articles", an application service. POST/PUT/DELETE /articles/:slug. The three writes are Create Article, Update Article, and Delete Article, all audited; Update Article additionally triggers Article Revision Service. It comprises "Create Article", "Delete Article" and "Update Article". It serves "Registered User".

You are building "Register & Authenticate", an application service. POST /users (register) and POST /users/login. Neither counts toward the rate limit (no authenticated user yet) nor is audited (not in the D2 action table). It serves "Anonymous Visitor".

You are building "Tags", an application service. GET /tags. Read-only, derived from Articles Service; never rate-limited or audited. It serves "Anonymous Visitor" and "Registered User".

You are building "Unfavorite Article", an application function. DELETE /articles/:slug/favorite. Audited as unfavorite/article with resourceId = slug. It triggers "Record Audit Entry" (unfavorite / article / <slug>).

You are building "Unfollow User", an application function. DELETE /profiles/:username/follow. Audited as unfollow/profile with resourceId = username. It triggers "Record Audit Entry" (unfollow / profile / <username>).

You are building "Update Article", an application function. PUT /articles/:slug. Audited as update/article with resourceId = slug. Triggers Record Article Revision with the state being replaced, before the update is applied. It triggers "Record Audit Entry" (update / article / <slug>). It triggers "Record Article Revision" (Captures the article's pre-update title/description/body as one revision before the new values are written.).

You are building "Update Current User", an application function. PUT /user. Audited as update/user with resourceId = username. It triggers "Record Audit Entry" (update / user / <username>).

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions. It is assigned to "Get Profile", "List Comments", "Register & Authenticate" and "Tags". It is assigned to "Browse Articles" (List and get, not feed — feed requires auth.).

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Article Revisions", "Audit Log", "Comments", "Favorites", "Manage Current User", "Profiles & Following" and "Publish Articles". It is assigned to "Handle Update Article Request" (The article's author submits PUT /articles/:slug.). It is assigned to "Browse Articles" (Adds the feed to what an anonymous visitor can browse.).
