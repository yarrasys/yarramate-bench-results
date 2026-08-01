# Ad-hoc context

Connected neighbourhood of delta#article-revision

## The pieces

You are building "Article", a data object. Slug, title, description, body, tagList, author, favoritesCount, createdAt, updatedAt. Owns its revisions (delta#article-revision) — deleting an article deletes them. It comprises "Article revision" (A revision cannot outlive its article; deleting the article deletes its revisions.).

You are building "Article revision", a data object. One replaced article state: title, description, body, revisedAt. Belongs to exactly one article; deleted when its article is deleted.

You are building "Revision Service", an application component. Invoked by the Article Service (core#article-service) on every PUT /api/articles/:slug, before the new state is applied: captures the article's pre-update title, description, and body as one revision. Answers GET /api/articles/:slug/revisions, author-only. It reads and writes "Article revision". Constrained by "motivation#c-revision-author-only" and "motivation#c-revision-immutable".
