# Ad-hoc context

Connected neighbourhood of components#favorites-service

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It serves "Favorites Service" (Confirms the target article exists before a comment is read, created, or deleted.).

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile.

You are building "Favorites Service", an application component. Favorite/unfavorite an article. Owns the favorite relation (user x article) as its own store, kept separate from the article record so Articles Service always reads it rather than trusting a denormalized counter. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Favorite". It is assigned to "Favorites". It serves "Comments Service" (Supplies favoritesCount and the caller's favorited flag on every article and article-list response.).

You are building "Favorite", a data object. A user x article relation recording that a user has favorited an article. Owned by Favorites Service; is the sole source of truth for favoritesCount and the caller's favorited flag.

You are building "Favorites", an application service. POST/DELETE /articles/:slug/favorite. Favorite Article and Unfavorite Article, both audited.
