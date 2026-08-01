# Ad-hoc context

Connected neighbourhood of delta#list-own-audit-records

## The pieces

You are building "AuditLogComponent", an application component. Cross-cutting recorder that HttpApi's route-and-dispatch invokes after a mutating request succeeds, independent of which domain component handled it. Also serves the caller-scoped GET /api/audit read. Realizes r-audit-log. It is assigned to "List own audit records".

You are building "List own audit records", an application service. Returns only the caller's own audit records, newest first, paginated by limit/offset (default 20/0). Maps to GET /api/audit; requires authentication. It serves "Member". Constrained by "motivation#c-audit-pagination" and "motivation#c-audit-scope". Owned by "AuditLogComponent".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "List own audit records".
