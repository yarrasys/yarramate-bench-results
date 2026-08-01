# Ad-hoc context

Connected neighbourhood of core#comments-api

## The pieces

You are building "Social blogging platform", a capability. The capability offered to the environment: register/authenticate, publish and manage articles, comment, follow, and favorite — exactly as specified by the pinned Conduit OpenAPI contract.

You are building "Comment Service", an application component. Owns comments on articles: list, create, delete. It realizes "Comments API".

You are building "Comments API", an application service. List, create, delete comments on an article. It realizes "Social blogging platform". It serves "Guest" and "Registered user".

"Guest" is a business actor. An unauthenticated visitor. Can read public articles, profiles, comments, and tags, and can register or log in. Never counted or exempted by rate limiting, since limiting applies only to authenticated mutations. It is assigned to "Comments API".

"Registered user" is a business actor. An authenticated Conduit user identified by a bearer JWT. Authors and manages their own articles and comments, follows other users, favorites articles, and reviews their own audit trail and their own articles' revision history. It is assigned to "Comments API".
