# Ad-hoc context

Connected neighbourhood of services#tags

## The pieces

You are building "Tags Service", an application component. Lists the distinct tags in use. Holds no store of its own; derives the list from Articles Service on every call. It is assigned to "Tags".

You are building "Tags", an application service. GET /tags. Read-only, derived from Articles Service; never rate-limited or audited. It serves "Anonymous Visitor" and "Registered User".

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions. It is assigned to "Tags".

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions.
