# Ad-hoc context

Connected neighbourhood of delta#revision-service

## Why this exists

Requirement "Article revision history (D3)": "PUT /api/articles/:slug must preserve the replaced version as a revision before applying the update. GET /api/articles/:slug/revisions (authentication required, author only — anyone else receives 403) returns revisions newest-first. An article never updated has revisionCount 0 and an empty list. Deleting the article deletes its revisions."

## The pieces

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them.

You are building "Article revision", a data object. One replaced article state: title, description, body, revisedAt. Belongs to exactly one article; deleted when its article is deleted.

You are building "Article Revisions API", an application service. GET /api/articles/:slug/revisions — newest-first list of the article's replaced states, author-only (403 for any other authenticated user).

You are building "Capture revision", an application function. Copies the article's current title, description, and body into a new revision record, timestamped, before the Article Service overwrites them with the update payload.

You are building "Revision Service", an application component. Invoked by the Article Service (core#article-service) on every PUT /api/articles/:slug, before the new state is applied: captures the article's pre-update title, description, and body as one revision. Answers GET /api/articles/:slug/revisions, author-only. It reads and writes "Article revision". It is assigned to "Capture revision". It reads "Article". It realizes "Article revision history (D3)" and "Article Revisions API". Constrained by "motivation#c-revision-author-only" and "motivation#c-revision-immutable".
