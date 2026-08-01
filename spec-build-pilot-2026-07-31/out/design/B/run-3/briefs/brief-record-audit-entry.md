# Ad-hoc context

Connected neighbourhood of delta#record-audit-entry

## The pieces

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags. It triggers "Record audit entry" (After a mutating request completes successfully, the domain service triggers one audit record. Failed requests never reach this step.).

You are building "Audit Log Service", an application component. Appends one audit record after every successful mutating request and answers GET /api/audit for the caller's own records. Never invoked for failed or unauthenticated requests. It is assigned to "Record audit entry". Constrained by "motivation#c-audit-append-only" and "motivation#c-audit-own-only".

You are building "Record audit entry", an application function. Appends one audit record — actor, action, resourceType, resourceId, timestamp — after a mutating request has completed successfully. The action/resourceType/resourceId triple is fixed per endpoint by SPEC-DELTA's D2 table (for example POST /api/articles -> create/article/slug; POST /api/profiles/:username/follow -> follow/profile/username); it is looked up per endpoint, not inferred generically from the HTTP verb and path.
