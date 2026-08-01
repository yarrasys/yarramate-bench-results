# Ad-hoc context

Connected neighbourhood of data#audit-record

## The pieces

You are building "Audit Log Service", an application component. D2. Owns the append-only audit record store. Every other domain component triggers it after a successful mutation; it never accepts a write except through that trigger. Exposes the caller's own records via GET /api/audit. It reads and writes "Audit Record".

You are building "Audit Record", a data object. actor, action, resourceType, resourceId, createdAt for one successful mutation. Append-only: never updated or deleted after being written. Owned by Audit Log Service.

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table. It writes "Audit Record".
