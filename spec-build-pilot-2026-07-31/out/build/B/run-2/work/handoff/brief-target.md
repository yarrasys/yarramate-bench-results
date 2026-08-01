# Conduit backend target architecture

The full planned system for implementers: every component, its owned data, its services, the actors that use it, and the motivation that justifies it.

## Why this exists

Constraint "Audit pagination defaults": "GET /api/audit paginates with limit/offset query parameters, defaulting to limit=20, offset=0. limit narrows the returned page; it never changes the reported auditCount."

Constraint "Audit records are caller-scoped": "A caller's audit response contains only their own records, ordered newest first."

Constraint "60 mutations per rolling 60 seconds": "Exactly 60 mutating requests per authenticated user in any rolling 60-second window; the request that would be the 61st in-window mutation receives 429. Chosen so the upstream conformance suite, well under 60 mutations per test user, passes untouched."

Constraint "Revisions are author-only": "GET /api/articles/{slug}/revisions requires authentication and returns 403 for any caller other than the article's author. revisions[0] is the most recently replaced state; an article never updated has revisionCount 0."

Driver "Recall risk from public implementations": "Hundreds of public Conduit implementations exist, so a coding agent may recall one wholesale. Recall covers the base surface but cannot reach the delta requirements, which did not exist when those implementations were written. Architectural intent must be explicit precisely where recall is weakest."

Driver "Frozen specification and conformance suites": "openapi.yml, SPEC-DELTA.md, and both Hurl suites (spec/hurl, spec/delta-hurl) are pinned before implementation starts. Conformance is mechanical: the gate is upstream suite passes AND delta suite passes, never a quality ranking."

Goal "Abuse-resistant mutation traffic": "A signed-in user cannot overwhelm the system with mutating requests, without penalizing legitimate use or unauthenticated onboarding (register, login)."

Goal "Accountable mutations": "Every successful state change is attributable to an actor, an action, and a resource, and is reviewable by that actor after the fact."

Goal "Full Conduit contract compliance": "Every base RealWorld/Conduit operation behaves exactly as openapi.yml specifies and passes spec/hurl/*.hurl unmodified."

Goal "Non-destructive article edits": "Updating an article never silently discards the content it replaces; the prior state remains retrievable by the article's author."

Principle "The spec states outcomes, not mechanisms": "SPEC-DELTA.md deliberately avoids mandating middleware, storage engines, or other implementation techniques for rate limiting, audit logging, or revision history, so the architectural choice is free. This model resolves that freedom into the concrete, named component boundaries declared in platform.yaml and delta.yaml; implementers should treat those names and boundaries as the intended decomposition, not as one option among several."

Requirement "Mutation audit trail": "Append one record per successful mutating request (actor, action, resourceType, resourceId, timestamp). Failed and unauthenticated requests are never recorded. Expose the trail paginated and scoped to the calling user." It realizes "Accountable mutations". Constrained by "Audit pagination defaults" and "Audit records are caller-scoped".

Requirement "Base API conformance": "Implement every operation in openapi.yml with matching request and response shapes, status codes, and error envelopes." It realizes "Full Conduit contract compliance".

Requirement "Per-user mutation rate limit": "Cap an authenticated user at 60 mutating requests (POST, PUT, DELETE) per rolling 60-second window. The request that exceeds the limit receives HTTP 429 with the standard error envelope. GET requests never count, and unauthenticated mutations (register, login) are exempt because there is no user to attribute." It realizes "Abuse-resistant mutation traffic". Constrained by "60 mutations per rolling 60 seconds".

Requirement "Article revision history": "PUT on an article preserves the replaced version as a revision. Revisions are author-only to read and are deleted with the article." It realizes "Non-destructive article edits". Constrained by "Revisions are author-only".

## The pieces

You are building "ArticleRevisionData", a data object. One row per replaced article state: title, description, body, revisedAt, and the article it belongs to. Owned by "RevisionHistoryComponent".

You are building "AuditLogComponent", an application component. Cross-cutting recorder that HttpApi's route-and-dispatch invokes after a mutating request succeeds, independent of which domain component handled it. Also serves the caller-scoped GET /api/audit read. Realizes r-audit-log. It reads and writes "AuditRecordData". It is assigned to "List own audit records" and "Record mutation". It realizes "Mutation audit trail".

You are building "AuditRecordData", a data object. One row per successful mutating request: actor, action, resourceType, resourceId, timestamp. Owned by "AuditLogComponent".

You are building "Capture replaced revision", an application service. Snapshots the article's pre-update title, description, and body as a new revision immediately before ArticlesComponent applies an update. An article updated twice has two revisions. It serves "Update article". Owned by "RevisionHistoryComponent".

You are building "Delete revisions for article", an application service. Removes every revision belonging to an article when ArticlesComponent deletes that article. It serves "Delete article". Owned by "RevisionHistoryComponent".

You are building "Enforce mutation rate limit", an application service. Evaluates the calling Member's rolling 60-second mutation count before HttpApi dispatches a mutating request; rejects the request with HTTP 429 and the standard error envelope once the count would exceed the threshold. Never invoked for GET requests or for unauthenticated register/login. It serves "Route and dispatch request". Constrained by "60 mutations per rolling 60 seconds". Owned by "RateLimiterMiddleware".

You are building "List article revisions", an application service. Returns an article's revisions, newest first (revisions[0] is the most recently replaced state). Requires authentication and is restricted to the article's Author; any other caller receives 403. An article never updated has revisionCount 0 and an empty list. Maps to GET /api/articles/{slug}/revisions. It serves "Author". Constrained by "Revisions are author-only". Owned by "RevisionHistoryComponent".

You are building "List own audit records", an application service. Returns only the caller's own audit records, newest first, paginated by limit/offset (default 20/0). Maps to GET /api/audit; requires authentication. It serves "Member". Constrained by "Audit pagination defaults" and "Audit records are caller-scoped". Owned by "AuditLogComponent".

You are building "RateLimitWindowData", a data object. Per-authenticated-Member rolling count of mutating requests in the current 60-second window. Owned by "RateLimiterMiddleware".

You are building "RateLimiterMiddleware", an application component. Cross-cutting gate that HttpApi's route-and-dispatch invokes before dispatching a mutating request from an authenticated Member, independent of which domain component ultimately handles it. Realizes r-rate-limit. It reads and writes "RateLimitWindowData". It is assigned to "Enforce mutation rate limit". It realizes "Per-user mutation rate limit".

You are building "Record mutation", an application service. Appends one audit record after HttpApi's dispatched operation completes successfully, using the fixed action/resourceType/ resourceId table from SPEC-DELTA.md D2. Never invoked on failure or for unauthenticated requests, since there is no actor to attribute. It serves "Route and dispatch request". Owned by "AuditLogComponent".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It reads and writes "ArticleRevisionData". It is assigned to "Capture replaced revision", "Delete revisions for article" and "List article revisions". It realizes "Article revision history". It reads "ArticleData" (Resolves the article's author to authorize revision access and to snapshot the title, description, and body being replaced.).

You are building "ArticleData", a data object. Slug, title, description, body, tagList, author reference, and timestamps per article. Owned by "ArticlesComponent".

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It reads and writes "ArticleData". It is assigned to "Create article", "Delete article", "Get feed", "Get article", "List articles", "List tags" and "Update article". It reads "FavoriteData" (Computes favorited and favoritesCount on Article responses.).

You are building "Authenticate caller", an application service. Verifies a stateless bearer JWT from the Authorization header and resolves the calling Member. Invoked by HttpApi's route-and-dispatch for every request that carries a token; requests without a token proceed as Guest where the operation allows it. It serves "Route and dispatch request". Owned by "IdentityComponent".

You are building "CommentData", a data object. Id, body, author reference, article reference, and timestamps per comment. Owned by "CommentsComponent".

You are building "CommentsComponent", an application component. Owns comments attached to articles. It reads and writes "CommentData". It is assigned to "Create comment", "Delete comment" and "List comments". It reads "ArticleData" (Validates that the parent article exists and resolves its slug.).

You are building "Create article", an application service. Maps to POST /articles (CreateArticle). It serves "Member". Owned by "ArticlesComponent".

You are building "Create comment", an application service. Maps to POST /articles/{slug}/comments (CreateArticleComment). It serves "Member". Owned by "CommentsComponent".

You are building "Delete article", an application service. Maps to DELETE /articles/{slug} (DeleteArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's delete-revisions-for-article (see delta.yaml). It triggers "Delete revisions for article". It serves "Author". Owned by "ArticlesComponent".

You are building "Delete comment", an application service. Maps to DELETE /articles/{slug}/comments/{id} (DeleteArticleComment). Restricted to the comment's Author; any other Member receives 403. It serves "Author". Owned by "CommentsComponent".

You are building "Favorite article", an application service. Maps to POST /articles/{slug}/favorite (CreateArticleFavorite). It serves "Member". Owned by "FavoritesComponent".

You are building "FavoriteData", a data object. Member-to-article pairs recording who favorited which article. Owned by "FavoritesComponent".

You are building "FavoritesComponent", an application component. Owns which members have favorited which articles, and is the source of the favorited and favoritesCount fields on Article responses. It reads and writes "FavoriteData". It is assigned to "Favorite article" and "Unfavorite article". It reads "ArticleData" (Confirms the target article exists before recording a favorite.).

You are building "FollowData", a data object. Follower-to-followee pairs recording who follows whom. Owned by "ProfileComponent".

You are building "Follow user", an application service. Maps to POST /profiles/{username}/follow (FollowUserByUsername). It serves "Member". Owned by "ProfileComponent".

You are building "Get article", an application service. Maps to GET /articles/{slug} (GetArticle). It serves "Guest". Owned by "ArticlesComponent".

You are building "Get current user", an application service. Maps to GET /user (GetCurrentUser). It serves "Member". Owned by "IdentityComponent".

You are building "Get feed", an application service. Maps to GET /articles/feed (GetArticlesFeed). It serves "Member". Owned by "ArticlesComponent".

You are building "Get profile", an application service. Maps to GET /profiles/{username} (GetProfileByUsername). It serves "Guest". Owned by "ProfileComponent".

You are building "HttpApi", an application component. The single HTTP ingress for every Conduit endpoint. Parses each request, resolves the caller's identity through IdentityComponent when a bearer token is present, and dispatches to the owning domain component. Hosts the mutating-request pipeline: this is where RateLimiterMiddleware and AuditLogComponent (see delta.yaml) attach, independent of which domain component ultimately handles the request. It is assigned to "Route and dispatch request".

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It reads and writes "UserAccountData". It is assigned to "Authenticate caller", "Get current user", "Login", "Register user" and "Update current user". It serves "HttpApi" (Authenticates bearer tokens on behalf of every routed request.).

You are building "List articles", an application service. Maps to GET /articles (GetArticles). It serves "Guest". Owned by "ArticlesComponent".

You are building "List comments", an application service. Maps to GET /articles/{slug}/comments (GetArticleComments). It serves "Guest". Owned by "CommentsComponent".

You are building "List tags", an application service. Maps to GET /tags (GetTags). It serves "Guest". Owned by "ArticlesComponent".

You are building "Login", an application service. Authenticates email and password and returns the user with an issued token. Maps to POST /users/login (Login). It serves "Guest". Owned by "IdentityComponent".

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It reads and writes "FollowData". It is assigned to "Follow user", "Get profile" and "Unfollow user". It reads "UserAccountData" (Renders username, bio, and image from the account record without maintaining a copy.). It serves "ArticlesComponent" (Supplies the embedded author Profile (username, bio, image, following) on Article responses.). It serves "CommentsComponent" (Supplies the embedded author Profile on Comment responses.).

You are building "Register user", an application service. Creates a new account and returns it with an issued token. Maps to POST /users (CreateUser). It serves "Guest". Owned by "IdentityComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Authenticate caller", "Create article", "Create comment", "Delete article", "Delete comment", "Favorite article", "Get feed", "Follow user", "Get article", "Get current user", "Get profile", "List articles", "List comments", "List tags", "Login", "Register user", "Unfavorite article", "Unfollow user", "Update article" and "Update current user". It triggers "Enforce mutation rate limit" (Only for a mutating request (POST, PUT, DELETE) from an authenticated Member; unauthenticated mutations (register, login) and all GET requests skip this step.). It triggers "Record mutation" (Only after the dispatched domain operation succeeds; skipped on any failure and for unauthenticated requests.). Owned by "HttpApi".

You are building "Unfavorite article", an application service. Maps to DELETE /articles/{slug}/favorite (DeleteArticleFavorite). It serves "Member". Owned by "FavoritesComponent".

You are building "Unfollow user", an application service. Maps to DELETE /profiles/{username}/follow (UnfollowUserByUsername). It serves "Member". Owned by "ProfileComponent".

You are building "Update article", an application service. Maps to PUT /articles/{slug} (UpdateArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's capture-replaced-revision before the new state is applied (see delta.yaml). It serves "Author". It triggers "Capture replaced revision" (Runs before the update is applied, snapshotting the state being replaced.). Owned by "ArticlesComponent".

You are building "Update current user", an application service. Maps to PUT /user (UpdateCurrentUser). It serves "Member". Owned by "IdentityComponent".

You are building "UserAccountData", a data object. Username, email, password hash, bio, and image per registered user. Owned by "IdentityComponent".

"Author" is a business role. The Member who owns the specific article or comment a request acts on. Determined per request by comparing the caller to the resource's stored author, not a persistent designation. Update, delete, and revision-listing operations authorize against this role and return 403 for any other Member. It is assigned to "List article revisions", "Delete article", "Delete comment" and "Update article". It specializes "Member" (Author is a Member evaluated against a specific resource's ownership, not a separate account type.).

"Guest" is a business actor. An unauthenticated visitor. May register, log in, and read public content (articles, profiles, comments, tags). Holds no session and is exempt from mutation rate limiting because there is no user to attribute a mutation to. It is assigned to "Get article", "Get profile", "List articles", "List comments", "List tags", "Login" and "Register user".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "List own audit records", "Create article", "Create comment", "Favorite article", "Follow user", "Get current user", "Get feed", "Unfavorite article", "Unfollow user" and "Update current user". It specializes "Guest" (Every behavior available to a Guest remains available once authenticated; Member additionally gains the behaviors that require a token.).
