# Ad-hoc context

Connected neighbourhood of components#articles-service

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Article". It is assigned to "Browse Articles" and "Publish Articles". It serves "Comments Service" (Confirms the target article exists before a comment is read, created, or deleted.). It serves "Favorites Service" (Confirms the target article exists before it is favorited or unfavorited.). It serves "Tags Service" (Supplies the article corpus that Tags Service derives its distinct tag list from.).

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile.

You are building "Favorites Service", an application component. Favorite/unfavorite an article. Owns the favorite relation (user x article) as its own store, kept separate from the article record so Articles Service always reads it rather than trusting a denormalized counter. It serves "Articles Service" (Supplies favoritesCount and the caller's favorited flag on every article and article-list response.).

You are building "Profiles Service", an application component. Public profile lookup and the follow/unfollow relationship between users. Owns the follow edge; depends on Identity Service's account fields (username, bio, image) to render a profile. It serves "Articles Service" (Supplies the embedded author Profile (username, bio, image, following) on every article and article-list response.).

You are building "Tags Service", an application component. Lists the distinct tags in use. Holds no store of its own; derives the list from Articles Service on every call.

You are building "Article", a data object. slug, title, description, body, tagList, author reference, createdAt, updatedAt. Owned by Articles Service. Does not store favoritesCount as a denormalized field — that is read from Favorites Service on every response.

You are building "Browse Articles", an application service. GET /articles, GET /articles/feed (auth required), GET /articles/:slug. Read-only; never rate-limited or audited.

You are building "Publish Articles", an application service. POST/PUT/DELETE /articles/:slug. The three writes are Create Article, Update Article, and Delete Article, all audited; Update Article additionally triggers Article Revision Service.
