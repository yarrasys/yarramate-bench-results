# Ad-hoc context

Connected neighbourhood of services#update-article

## The pieces

You are building "Enforce Rate Limit", an application function. Runs only for an authenticated mutating (POST/PUT/DELETE) request, after Authenticate Request succeeds. Counts against the caller's Rate Limit Window; the 61st request inside a rolling 60 seconds gets 429 with the rate-limit error envelope instead of reaching the domain service. Registration and login never reach this function — they are unauthenticated. It triggers "Update Article".

You are building "Record Article Revision", an application function. Appends one Article Revision capturing the article's title/description/body immediately before Update Article overwrites them.

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Publish Articles", an application service. POST/PUT/DELETE /articles/:slug. The three writes are Create Article, Update Article, and Delete Article, all audited; Update Article additionally triggers Article Revision Service. It comprises "Update Article".

You are building "Update Article", an application function. PUT /articles/:slug. Audited as update/article with resourceId = slug. Triggers Record Article Revision with the state being replaced, before the update is applied. It triggers "Record Audit Entry" (update / article / <slug>). It triggers "Record Article Revision" (Captures the article's pre-update title/description/body as one revision before the new values are written.).
