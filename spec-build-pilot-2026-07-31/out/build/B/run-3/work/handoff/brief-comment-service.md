# Ad-hoc context

Connected neighbourhood of core#comment-service

## Why this exists

Requirement "Base spec compliance": "Every endpoint, status code, and payload shape declared in spec/openapi.yml, verified mechanically by spec/hurl/*.hurl."

## The pieces

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them.

You are building "Comment", a data object. Body, author, article, createdAt, updatedAt.

You are building "Comment Service", an application component. Owns comments on articles: list, create, delete. It reads "Article" and "User account". It reads and writes "Comment". It realizes "Base spec compliance" and "Comments API".

You are building "Comments API", an application service. List, create, delete comments on an article.

You are building "User account", a data object. Username, email, password hash, bio, image.
