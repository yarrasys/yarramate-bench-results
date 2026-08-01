# Ad-hoc context

Connected neighbourhood of components#audit-log-service

## Why this exists

Requirement "D2 — audit log": "Append one audit record (actor, action, resourceType, resourceId, timestamp) for every successful mutating request listed in SPEC-DELTA.md's D2 table, and only those. Expose GET /api/audit (auth required) returning the caller's own records newest-first, paginated by limit/offset (defaults 20/0)."

## The pieces

You are building "Audit Log Service", an application component. D2. Owns the append-only audit record store. Every other domain component triggers it after a successful mutation; it never accepts a write except through that trigger. Exposes the caller's own records via GET /api/audit. It realizes "D2 — audit log". It reads and writes "Audit Record". It is assigned to "Record Audit Entry" and "Audit Log".

You are building "Audit Record", a data object. actor, action, resourceType, resourceId, createdAt for one successful mutation. Append-only: never updated or deleted after being written. Owned by Audit Log Service.

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Audit Log", an application service. GET /api/audit (D2). Read-only, auth required, returns only the caller's own records.
