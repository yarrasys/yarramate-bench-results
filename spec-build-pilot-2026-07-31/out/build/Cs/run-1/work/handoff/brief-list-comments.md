# Ad-hoc context

Connected neighbourhood of services#list-comments

## The pieces

You are building "Comments", an application service. GET /articles/:slug/comments (read, auth optional) and POST/DELETE /articles/:slug/comments (write, auth required). The writes are Create Comment and Delete Comment, both audited. It comprises "List Comments".

You are building "List Comments", an application function.

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions. It is assigned to "List Comments".
