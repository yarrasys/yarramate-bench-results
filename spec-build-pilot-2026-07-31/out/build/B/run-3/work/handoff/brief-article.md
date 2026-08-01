# Ad-hoc context

Connected neighbourhood of core#article

## The pieces

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them. It comprises "Article revision" (A revision cannot outlive its article; deleting the article deletes its revisions.).

You are building "Article Service", an application component. Owns article CRUD, the global and feed article listings, tag filtering, and the favorite/unfavorite relationship between a user and an article. On every update, delegates revision capture to the Revision Service (delta#revision-service) before persisting the new state. It reads and writes "Article".

You are building "Comment Service", an application component. Owns comments on articles: list, create, delete. It reads "Article".

You are building "Article revision", a data object. One replaced article state: title, description, body, revisedAt. Belongs to exactly one article; deleted when its article is deleted.

You are building "Revision Service", an application component. Invoked by the Article Service (core#article-service) on every PUT /api/articles/:slug, before the new state is applied: captures the article's pre-update title, description, and body as one revision. Answers GET /api/articles/:slug/revisions, author-only. It reads "Article". Constrained by "motivation#c-revision-author-only" and "motivation#c-revision-immutable".
