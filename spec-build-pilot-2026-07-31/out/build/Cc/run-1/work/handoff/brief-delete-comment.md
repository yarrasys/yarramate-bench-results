# Ad-hoc context

Connected neighbourhood of services#delete-comment

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Comments", an application service. GET /articles/:slug/comments (read, auth optional) and POST/DELETE /articles/:slug/comments (write, auth required). The writes are Create Comment and Delete Comment, both audited. It comprises "Delete Comment".

You are building "Delete Comment", an application function. DELETE /articles/:slug/comments/:id. Audited as delete/comment with resourceId = the comment's id. It triggers "Record Audit Entry" (delete / comment / <comment id>).
