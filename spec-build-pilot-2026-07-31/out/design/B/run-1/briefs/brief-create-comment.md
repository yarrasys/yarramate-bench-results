# Ad-hoc context

Connected neighbourhood of services#create-comment

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Comments", an application service. GET /articles/:slug/comments (read, auth optional) and POST/DELETE /articles/:slug/comments (write, auth required). The writes are Create Comment and Delete Comment, both audited. It comprises "Create Comment".

You are building "Create Comment", an application function. POST /articles/:slug/comments. Audited as create/comment with resourceId = the new comment's id. It triggers "Record Audit Entry" (create / comment / <comment id>).
