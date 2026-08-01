# Ad-hoc context

Connected neighbourhood of core#article-service

## Why this exists

Requirement "Base spec compliance": "Every endpoint, status code, and payload shape declared in spec/openapi.yml, verified mechanically by spec/hurl/*.hurl."

## The pieces

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them.

You are building "Article Service", an application component. Owns article CRUD, the global and feed article listings, tag filtering, and the favorite/unfavorite relationship between a user and an article. On every update, delegates revision capture to the Revision Service (delta#revision-service) before persisting the new state. It reads and writes "Article" and "Favorite". It reads "User account". It realizes "Articles API" and "Base spec compliance".

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags.

You are building "Favorite", a data object. A user-to-article favorite pair; the source of an article's favorited flag and favoritesCount.

You are building "User account", a data object. Username, email, password hash, bio, image.
