# Ad-hoc context

Connected neighbourhood of services#comments

## The pieces

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile. It is assigned to "Comments".

You are building "Comments", an application service. GET /articles/:slug/comments (read, auth optional) and POST/DELETE /articles/:slug/comments (write, auth required). The writes are Create Comment and Delete Comment, both audited. It comprises "Create Comment", "Delete Comment" and "List Comments". It serves "Registered User". It serves "Anonymous Visitor" (List only — create/delete require auth.).

You are building "Create Comment", an application function. POST /articles/:slug/comments. Audited as create/comment with resourceId = the new comment's id.

You are building "Delete Comment", an application function. DELETE /articles/:slug/comments/:id. Audited as delete/comment with resourceId = the comment's id.

You are building "List Comments", an application function.

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions.

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Comments".
