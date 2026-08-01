# Ad-hoc context

Connected neighbourhood of components#comments-service

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Comment". It is assigned to "Comments".

You are building "Favorites Service", an application component. Favorite/unfavorite an article. Owns the favorite relation (user x article) as its own store, kept separate from the article record so Articles Service always reads it rather than trusting a denormalized counter. It serves "Comments Service" (Supplies favoritesCount and the caller's favorited flag on every article and article-list response.).

You are building "Profiles Service", an application component. Public profile lookup and the follow/unfollow relationship between users. Owns the follow edge; depends on Identity Service's account fields (username, bio, image) to render a profile. It serves "Comments Service" (Supplies the embedded author Profile (username, bio, image, following) on every article and article-list response.).

You are building "Comment", a data object. Integer id, body, author reference, article reference, createdAt, updatedAt. Owned by Comments Service.

You are building "Comments", an application service. GET /articles/:slug/comments (read, auth optional) and POST/DELETE /articles/:slug/comments (write, auth required). The writes are Create Comment and Delete Comment, both audited.
