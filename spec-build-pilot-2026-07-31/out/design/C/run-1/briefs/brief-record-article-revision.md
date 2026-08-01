# Ad-hoc context

Connected neighbourhood of delta#record-article-revision

## The pieces

You are building "Article Revision Service", an application component. D3. Owns the article revision store. Articles Service triggers it once per successful article update with the state being replaced; it never accepts a write except through that trigger. Exposes an article's revisions to its author only. It is assigned to "Record Article Revision".

You are building "Article Revision", a data object. The title/description/body an article had immediately before one PUT replaced it, plus revisedAt. Owned by Article Revision Service; deleted together with its article.

You are building "Record Article Revision", an application function. Appends one Article Revision capturing the article's title/description/body immediately before Update Article overwrites them. It writes "Article Revision".

You are building "Update Article", an application function. PUT /articles/:slug. Audited as update/article with resourceId = slug. Triggers Record Article Revision with the state being replaced, before the update is applied. It triggers "Record Article Revision" (Captures the article's pre-update title/description/body as one revision before the new values are written.).
