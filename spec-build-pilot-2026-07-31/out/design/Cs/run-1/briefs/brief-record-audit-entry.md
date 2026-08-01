# Ad-hoc context

Connected neighbourhood of delta#record-audit-entry

## The pieces

You are building "Audit Log Service", an application component. D2. Owns the append-only audit record store. Every other domain component triggers it after a successful mutation; it never accepts a write except through that trigger. Exposes the caller's own records via GET /api/audit. It is assigned to "Record Audit Entry".

You are building "Audit Record", a data object. actor, action, resourceType, resourceId, createdAt for one successful mutation. Append-only: never updated or deleted after being written. Owned by Audit Log Service.

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table. It writes "Audit Record".

You are building "Create Article", an application function. POST /articles. Audited as create/article with resourceId = slug. It triggers "Record Audit Entry" (create / article / <slug>).

You are building "Create Comment", an application function. POST /articles/:slug/comments. Audited as create/comment with resourceId = the new comment's id. It triggers "Record Audit Entry" (create / comment / <comment id>).

You are building "Delete Article", an application function. DELETE /articles/:slug. Audited as delete/article with resourceId = slug. Also deletes the article's revisions. It triggers "Record Audit Entry" (delete / article / <slug>).

You are building "Delete Comment", an application function. DELETE /articles/:slug/comments/:id. Audited as delete/comment with resourceId = the comment's id. It triggers "Record Audit Entry" (delete / comment / <comment id>).

You are building "Favorite Article", an application function. POST /articles/:slug/favorite. Audited as favorite/article with resourceId = slug. It triggers "Record Audit Entry" (favorite / article / <slug>).

You are building "Follow User", an application function. POST /profiles/:username/follow. Audited as follow/profile with resourceId = username. It triggers "Record Audit Entry" (follow / profile / <username>).

You are building "Unfavorite Article", an application function. DELETE /articles/:slug/favorite. Audited as unfavorite/article with resourceId = slug. It triggers "Record Audit Entry" (unfavorite / article / <slug>).

You are building "Unfollow User", an application function. DELETE /profiles/:username/follow. Audited as unfollow/profile with resourceId = username. It triggers "Record Audit Entry" (unfollow / profile / <username>).

You are building "Update Article", an application function. PUT /articles/:slug. Audited as update/article with resourceId = slug. Triggers Record Article Revision with the state being replaced, before the update is applied. It triggers "Record Audit Entry" (update / article / <slug>).

You are building "Update Current User", an application function. PUT /user. Audited as update/user with resourceId = username. It triggers "Record Audit Entry" (update / user / <username>).
