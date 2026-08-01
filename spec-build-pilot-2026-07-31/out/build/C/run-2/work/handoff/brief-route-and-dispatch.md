# Ad-hoc context

Connected neighbourhood of platform#route-and-dispatch

## The pieces

You are building "Enforce mutation rate limit", an application service. Evaluates the calling Member's rolling 60-second mutation count before HttpApi dispatches a mutating request; rejects the request with HTTP 429 and the standard error envelope once the count would exceed the threshold. Never invoked for GET requests or for unauthenticated register/login. It serves "Route and dispatch request". Constrained by "motivation#c-rate-limit-threshold". Owned by "delta#rate-limiter".

You are building "Record mutation", an application service. Appends one audit record after HttpApi's dispatched operation completes successfully, using the fixed action/resourceType/ resourceId table from SPEC-DELTA.md D2. Never invoked on failure or for unauthenticated requests, since there is no actor to attribute. It serves "Route and dispatch request". Owned by "delta#audit-log".

You are building "Authenticate caller", an application service. Verifies a stateless bearer JWT from the Authorization header and resolves the calling Member. Invoked by HttpApi's route-and-dispatch for every request that carries a token; requests without a token proceed as Guest where the operation allows it. It serves "Route and dispatch request". Owned by "platform#identity".

You are building "Create article", an application service. Maps to POST /articles (CreateArticle). Owned by "platform#articles".

You are building "Create comment", an application service. Maps to POST /articles/{slug}/comments (CreateArticleComment). Owned by "platform#comments".

You are building "Delete article", an application service. Maps to DELETE /articles/{slug} (DeleteArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's delete-revisions-for-article (see delta.yaml). Owned by "platform#articles".

You are building "Delete comment", an application service. Maps to DELETE /articles/{slug}/comments/{id} (DeleteArticleComment). Restricted to the comment's Author; any other Member receives 403. Owned by "platform#comments".

You are building "Favorite article", an application service. Maps to POST /articles/{slug}/favorite (CreateArticleFavorite). Owned by "platform#favorites".

You are building "Follow user", an application service. Maps to POST /profiles/{username}/follow (FollowUserByUsername). Owned by "platform#profile".

You are building "Get article", an application service. Maps to GET /articles/{slug} (GetArticle). Owned by "platform#articles".

You are building "Get current user", an application service. Maps to GET /user (GetCurrentUser). Owned by "platform#identity".

You are building "Get feed", an application service. Maps to GET /articles/feed (GetArticlesFeed). Owned by "platform#articles".

You are building "Get profile", an application service. Maps to GET /profiles/{username} (GetProfileByUsername). Owned by "platform#profile".

You are building "HttpApi", an application component. The single HTTP ingress for every Conduit endpoint. Parses each request, resolves the caller's identity through IdentityComponent when a bearer token is present, and dispatches to the owning domain component. Hosts the mutating-request pipeline: this is where RateLimiterMiddleware and AuditLogComponent (see delta.yaml) attach, independent of which domain component ultimately handles the request. It is assigned to "Route and dispatch request".

You are building "List articles", an application service. Maps to GET /articles (GetArticles). Owned by "platform#articles".

You are building "List comments", an application service. Maps to GET /articles/{slug}/comments (GetArticleComments). Owned by "platform#comments".

You are building "List tags", an application service. Maps to GET /tags (GetTags). Owned by "platform#articles".

You are building "Login", an application service. Authenticates email and password and returns the user with an issued token. Maps to POST /users/login (Login). Owned by "platform#identity".

You are building "Register user", an application service. Creates a new account and returns it with an issued token. Maps to POST /users (CreateUser). Owned by "platform#identity".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Authenticate caller", "Create article", "Create comment", "Delete article", "Delete comment", "Favorite article", "Get feed", "Follow user", "Get article", "Get current user", "Get profile", "List articles", "List comments", "List tags", "Login", "Register user", "Unfavorite article", "Unfollow user", "Update article" and "Update current user". It triggers "Enforce mutation rate limit" (Only for a mutating request (POST, PUT, DELETE) from an authenticated Member; unauthenticated mutations (register, login) and all GET requests skip this step.). It triggers "Record mutation" (Only after the dispatched domain operation succeeds; skipped on any failure and for unauthenticated requests.). Owned by "HttpApi".

You are building "Unfavorite article", an application service. Maps to DELETE /articles/{slug}/favorite (DeleteArticleFavorite). Owned by "platform#favorites".

You are building "Unfollow user", an application service. Maps to DELETE /profiles/{username}/follow (UnfollowUserByUsername). Owned by "platform#profile".

You are building "Update article", an application service. Maps to PUT /articles/{slug} (UpdateArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's capture-replaced-revision before the new state is applied (see delta.yaml). Owned by "platform#articles".

You are building "Update current user", an application service. Maps to PUT /user (UpdateCurrentUser). Owned by "platform#identity".
