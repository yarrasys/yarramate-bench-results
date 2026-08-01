# Ad-hoc context

Connected neighbourhood of core#profiles-api

## The pieces

You are building "Social blogging platform", a capability. The capability offered to the environment: register/authenticate, publish and manage articles, comment, follow, and favorite — exactly as specified by the pinned Conduit OpenAPI contract.

You are building "Profile Service", an application component. Owns profile lookup and the follow/unfollow relationship between users. It realizes "Profiles API".

You are building "Profiles API", an application service. Get profile, follow, unfollow. It realizes "Social blogging platform". It serves "Guest" and "Registered user".

"Guest" is a business actor. An unauthenticated visitor. Can read public articles, profiles, comments, and tags, and can register or log in. Never counted or exempted by rate limiting, since limiting applies only to authenticated mutations. It is assigned to "Profiles API".

"Registered user" is a business actor. An authenticated Conduit user identified by a bearer JWT. Authors and manages their own articles and comments, follows other users, favorites articles, and reviews their own audit trail and their own articles' revision history. It is assigned to "Profiles API".
