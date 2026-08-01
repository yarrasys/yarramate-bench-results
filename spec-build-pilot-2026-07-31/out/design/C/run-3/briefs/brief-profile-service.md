# Ad-hoc context

Connected neighbourhood of core#profile-service

## Why this exists

Requirement "Base spec compliance": "Every endpoint, status code, and payload shape declared in spec/openapi.yml, verified mechanically by spec/hurl/*.hurl."

## The pieces

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them.

You are building "Profile Service", an application component. Owns profile lookup and the follow/unfollow relationship between users. It reads and writes "Article". It reads "User account". It realizes "Base spec compliance" and "Profiles API".

You are building "Profiles API", an application service. Get profile, follow, unfollow.

You are building "User account", a data object. Username, email, password hash, bio, image.
