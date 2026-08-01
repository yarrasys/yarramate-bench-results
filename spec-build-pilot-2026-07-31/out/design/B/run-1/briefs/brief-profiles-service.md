# Ad-hoc context

Connected neighbourhood of components#profiles-service

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile.

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile.

You are building "Profiles Service", an application component. Public profile lookup and the follow/unfollow relationship between users. Owns the follow edge; depends on Identity Service's account fields (username, bio, image) to render a profile. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Follow". It is assigned to "Profiles & Following". It serves "Articles Service" (Supplies the embedded author Profile (username, bio, image, following) on every article and article-list response.). It serves "Comments Service" (Supplies the embedded commenter Profile on every comment response.).

You are building "Follow", a data object. A directed follower -> followee edge between two user accounts. Owned by Profiles Service.

You are building "Profiles & Following", an application service. GET /profiles/:username (read, auth optional) and POST/DELETE /profiles/:username/follow (write, auth required). The writes are Follow User and Unfollow User, both audited.
