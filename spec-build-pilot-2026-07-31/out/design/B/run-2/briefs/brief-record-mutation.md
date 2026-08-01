# Ad-hoc context

Connected neighbourhood of delta#record-mutation

## The pieces

You are building "AuditLogComponent", an application component. Cross-cutting recorder that HttpApi's route-and-dispatch invokes after a mutating request succeeds, independent of which domain component handled it. Also serves the caller-scoped GET /api/audit read. Realizes r-audit-log. It is assigned to "Record mutation".

You are building "Record mutation", an application service. Appends one audit record after HttpApi's dispatched operation completes successfully, using the fixed action/resourceType/ resourceId table from SPEC-DELTA.md D2. Never invoked on failure or for unauthenticated requests, since there is no actor to attribute. It serves "Route and dispatch request". Owned by "AuditLogComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Record mutation" (Only after the dispatched domain operation succeeds; skipped on any failure and for unauthenticated requests.). Owned by "platform#http-api".
