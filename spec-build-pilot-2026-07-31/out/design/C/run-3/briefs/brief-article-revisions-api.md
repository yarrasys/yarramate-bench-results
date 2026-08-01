# Ad-hoc context

Connected neighbourhood of delta#article-revisions-api

## The pieces

You are building "Article Revisions API", an application service. GET /api/articles/:slug/revisions — newest-first list of the article's replaced states, author-only (403 for any other authenticated user). It serves "Registered user".

You are building "Revision Service", an application component. Invoked by the Article Service (core#article-service) on every PUT /api/articles/:slug, before the new state is applied: captures the article's pre-update title, description, and body as one revision. Answers GET /api/articles/:slug/revisions, author-only. It realizes "Article Revisions API". Constrained by "motivation#c-revision-author-only" and "motivation#c-revision-immutable".

"Registered user" is a business actor. An authenticated Conduit user identified by a bearer JWT. Authors and manages their own articles and comments, follows other users, favorites articles, and reviews their own audit trail and their own articles' revision history. It is assigned to "Article Revisions API".
