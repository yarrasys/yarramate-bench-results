# Ad-hoc context

Connected neighbourhood of delta#audit-log-service

## Why this exists

Requirement "Audit log (D2)": "Every successful mutating request appends one audit record: actor, action, resourceType, resourceId, timestamp. Failed and unauthenticated requests are not recorded. GET /api/audit (authentication required) returns only the caller's own records, newest first, paginated by limit/offset (defaults 20/0). The action/resourceType/resourceId triple per endpoint is fixed by the SPEC-DELTA D2 table and scored literally."

## The pieces

You are building "Audit Log API", an application service. GET /api/audit — the caller's own audit records, newest first, paginated by limit/offset (defaults 20/0).

You are building "Audit Log Service", an application component. Appends one audit record after every successful mutating request and answers GET /api/audit for the caller's own records. Never invoked for failed or unauthenticated requests. It reads and writes "Audit record". It is assigned to "Record audit entry". It realizes "Audit Log API" and "Audit log (D2)". Constrained by "motivation#c-audit-append-only" and "motivation#c-audit-own-only".

You are building "Audit record", a data object. One entry: actor (user), action, resourceType, resourceId, timestamp (createdAt). Written once, append-only; application behavior never updates or deletes one.

You are building "Record audit entry", an application function. Appends one audit record — actor, action, resourceType, resourceId, timestamp — after a mutating request has completed successfully. The action/resourceType/resourceId triple is fixed per endpoint by SPEC-DELTA's D2 table (for example POST /api/articles -> create/article/slug; POST /api/profiles/:username/follow -> follow/profile/username); it is looked up per endpoint, not inferred generically from the HTTP verb and path.
