# Ad-hoc context

Connected neighbourhood of services#publish-articles

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It is assigned to "Publish Articles".

You are building "Create Article", an application function. POST /articles. Audited as create/article with resourceId = slug.

You are building "Delete Article", an application function. DELETE /articles/:slug. Audited as delete/article with resourceId = slug. Also deletes the article's revisions.

You are building "Publish Articles", an application service. POST/PUT/DELETE /articles/:slug. The three writes are Create Article, Update Article, and Delete Article, all audited; Update Article additionally triggers Article Revision Service. It comprises "Create Article", "Delete Article" and "Update Article". It serves "Registered User".

You are building "Update Article", an application function. PUT /articles/:slug. Audited as update/article with resourceId = slug. Triggers Record Article Revision with the state being replaced, before the update is applied.

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Publish Articles".
