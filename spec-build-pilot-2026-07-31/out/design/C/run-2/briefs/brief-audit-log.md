# Ad-hoc context

Connected neighbourhood of delta#audit-log

## Why this exists

Requirement "Mutation audit trail": "Append one record per successful mutating request (actor, action, resourceType, resourceId, timestamp). Failed and unauthenticated requests are never recorded. Expose the trail paginated and scoped to the calling user." Constrained by "motivation#c-audit-pagination" and "motivation#c-audit-scope".

## The pieces

You are building "ArticleRevisionData", a data object. One row per replaced article state: title, description, body, revisedAt, and the article it belongs to. Owned by "delta#revision-history".

You are building "AuditLogComponent", an application component. Cross-cutting recorder that HttpApi's route-and-dispatch invokes after a mutating request succeeds, independent of which domain component handled it. Also serves the caller-scoped GET /api/audit read. Realizes r-audit-log. It reads and writes "ArticleRevisionData". It is assigned to "List own audit records" and "Record mutation". It realizes "Mutation audit trail".

You are building "List own audit records", an application service. Returns only the caller's own audit records, newest first, paginated by limit/offset (default 20/0). Maps to GET /api/audit; requires authentication. Constrained by "motivation#c-audit-pagination" and "motivation#c-audit-scope". Owned by "AuditLogComponent".

You are building "Record mutation", an application service. Appends one audit record after HttpApi's dispatched operation completes successfully, using the fixed action/resourceType/ resourceId table from SPEC-DELTA.md D2. Never invoked on failure or for unauthenticated requests, since there is no actor to attribute. Owned by "AuditLogComponent".
