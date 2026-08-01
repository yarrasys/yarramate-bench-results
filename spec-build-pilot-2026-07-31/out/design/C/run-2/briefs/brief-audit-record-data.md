# Ad-hoc context

Connected neighbourhood of delta#audit-record-data

## The pieces

You are building "AuditRecordData", a data object. One row per successful mutating request: actor, action, resourceType, resourceId, timestamp. Owned by "delta#audit-log".

You are building "RateLimiterMiddleware", an application component. Cross-cutting gate that HttpApi's route-and-dispatch invokes before dispatching a mutating request from an authenticated Member, independent of which domain component ultimately handles it. Realizes r-rate-limit. It reads and writes "AuditRecordData".
