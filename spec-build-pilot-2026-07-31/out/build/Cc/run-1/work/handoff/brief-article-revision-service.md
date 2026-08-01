# Ad-hoc context

Connected neighbourhood of components#article-revision-service

## Why this exists

Requirement "D3 — article revision history": "PUT /api/articles/:slug preserves the replaced title/description/body as a revision before applying the update. Expose GET /api/articles/:slug/revisions (auth required, author-only, else 403) returning revisions newest-first with revisionCount; an unedited article returns an empty list and revisionCount 0; deleting the article deletes its revisions."

## The pieces

You are building "Article Revision Service", an application component. D3. Owns the article revision store. Articles Service triggers it once per successful article update with the state being replaced; it never accepts a write except through that trigger. Exposes an article's revisions to its author only. It realizes "D3 — article revision history". It reads and writes "Article Revision". It is assigned to "Record Article Revision" and "Article Revisions".

You are building "Article Revision", a data object. The title/description/body an article had immediately before one PUT replaced it, plus revisedAt. Owned by Article Revision Service; deleted together with its article.

You are building "Record Article Revision", an application function. Appends one Article Revision capturing the article's title/description/body immediately before Update Article overwrites them.

You are building "Article Revisions", an application service. GET /api/articles/:slug/revisions (D3). Read-only, auth required, author-only.
