# Ad-hoc context

Connected neighbourhood of core#articles-api

## The pieces

You are building "Article Service", an application component. Owns article CRUD, the global and feed article listings, tag filtering, and the favorite/unfavorite relationship between a user and an article. On every update, delegates revision capture to the Revision Service (delta#revision-service) before persisting the new state. It realizes "Articles API".

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags. It realizes "Social blogging platform". It serves "Guest" and "Registered user". It triggers "Record audit entry" (After a mutating request completes successfully, the domain service triggers one audit record. Failed requests never reach this step.). It triggers "Capture revision" (Specifically on PUT /api/articles/:slug, the Article Service triggers revision capture before persisting the new state. No other mutation touches the Revision Service.).

You are building "Social blogging platform", a capability. The capability offered to the environment: register/authenticate, publish and manage articles, comment, follow, and favorite — exactly as specified by the pinned Conduit OpenAPI contract.

You are building "Capture revision", an application function. Copies the article's current title, description, and body into a new revision record, timestamped, before the Article Service overwrites them with the update payload.

You are building "Enforce mutation rate limit", an application function. Rejects the current mutating request with 429 if the acting user already has 60 recorded mutation timestamps within the trailing 60 seconds; otherwise records this request's timestamp and lets dispatch continue. It triggers "Articles API" (Continues to the owning domain service once the request is within the caller's rate limit. Articles is shown as the representative path; the same gate applies analogously to every mutating endpoint on Comments, Profiles, and current-user update.).

You are building "Record audit entry", an application function. Appends one audit record — actor, action, resourceType, resourceId, timestamp — after a mutating request has completed successfully. The action/resourceType/resourceId triple is fixed per endpoint by SPEC-DELTA's D2 table (for example POST /api/articles -> create/article/slug; POST /api/profiles/:username/follow -> follow/profile/username); it is looked up per endpoint, not inferred generically from the HTTP verb and path.

"Guest" is a business actor. An unauthenticated visitor. Can read public articles, profiles, comments, and tags, and can register or log in. Never counted or exempted by rate limiting, since limiting applies only to authenticated mutations. It is assigned to "Articles API".

"Registered user" is a business actor. An authenticated Conduit user identified by a bearer JWT. Authors and manages their own articles and comments, follows other users, favorites articles, and reviews their own audit trail and their own articles' revision history. It is assigned to "Articles API".
