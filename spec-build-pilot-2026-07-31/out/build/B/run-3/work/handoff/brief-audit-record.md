# Ad-hoc context

Connected neighbourhood of delta#audit-record

## The pieces

You are building "Audit Log Service", an application component. Appends one audit record after every successful mutating request and answers GET /api/audit for the caller's own records. Never invoked for failed or unauthenticated requests. It reads and writes "Audit record". Constrained by "motivation#c-audit-append-only" and "motivation#c-audit-own-only".

You are building "Audit record", a data object. One entry: actor (user), action, resourceType, resourceId, timestamp (createdAt). Written once, append-only; application behavior never updates or deletes one.
