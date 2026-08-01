# Ad-hoc context

Connected neighbourhood of components#article-revision-service

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Article Revision Service", an application component. D3. Owns the article revision store. Articles Service triggers it once per successful article update with the state being replaced; it never accepts a write except through that trigger. Exposes an article's revisions to its author only. It realizes "Implement the pinned OpenAPI surface". It reads and writes "Article Revision". It is assigned to "Record Article Revision" and "Article Revisions".

You are building "Article Revision", a data object. The title/description/body an article had immediately before one PUT replaced it, plus revisedAt. Owned by Article Revision Service; deleted together with its article.

You are building "Record Article Revision", an application function. Appends one Article Revision capturing the article's title/description/body immediately before Update Article overwrites them.

You are building "Article Revisions", an application service. GET /api/articles/:slug/revisions (D3). Read-only, auth required, author-only.
