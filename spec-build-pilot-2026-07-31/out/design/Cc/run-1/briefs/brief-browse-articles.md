# Ad-hoc context

Connected neighbourhood of services#browse-articles

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It is assigned to "Browse Articles".

You are building "Browse Articles", an application service. GET /articles, GET /articles/feed (auth required), GET /articles/:slug. Read-only; never rate-limited or audited. It serves "Registered User". It serves "Anonymous Visitor" (List and get, not feed — feed requires auth.).

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions. It is assigned to "Browse Articles" (List and get, not feed — feed requires auth.).

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Browse Articles" (Adds the feed to what an anonymous visitor can browse.).
