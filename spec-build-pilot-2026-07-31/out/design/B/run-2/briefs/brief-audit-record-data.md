# Ad-hoc context

Connected neighbourhood of delta#audit-record-data

## The pieces

You are building "AuditLogComponent", an application component. Cross-cutting recorder that HttpApi's route-and-dispatch invokes after a mutating request succeeds, independent of which domain component handled it. Also serves the caller-scoped GET /api/audit read. Realizes r-audit-log. It reads and writes "AuditRecordData".

You are building "AuditRecordData", a data object. One row per successful mutating request: actor, action, resourceType, resourceId, timestamp. Owned by "AuditLogComponent".
