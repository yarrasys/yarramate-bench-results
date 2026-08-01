# Ad-hoc context

Connected neighbourhood of services#delete-article

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Delete Article", an application function. DELETE /articles/:slug. Audited as delete/article with resourceId = slug. Also deletes the article's revisions. It triggers "Record Audit Entry" (delete / article / <slug>).

You are building "Publish Articles", an application service. POST/PUT/DELETE /articles/:slug. The three writes are Create Article, Update Article, and Delete Article, all audited; Update Article additionally triggers Article Revision Service. It comprises "Delete Article".
