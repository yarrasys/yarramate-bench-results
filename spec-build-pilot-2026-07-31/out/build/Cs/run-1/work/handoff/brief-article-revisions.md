# Ad-hoc context

Connected neighbourhood of services#article-revisions

## The pieces

You are building "Article Revision Service", an application component. D3. Owns the article revision store. Articles Service triggers it once per successful article update with the state being replaced; it never accepts a write except through that trigger. Exposes an article's revisions to its author only. It is assigned to "Article Revisions".

You are building "Article Revisions", an application service. GET /api/articles/:slug/revisions (D3). Read-only, auth required, author-only. It serves "Registered User" (Author-only in practice — see con-revisions-author-only.).

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Article Revisions".
