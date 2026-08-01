# Ad-hoc context

Connected neighbourhood of delta#audit-log-api

## The pieces

You are building "Audit Log API", an application service. GET /api/audit — the caller's own audit records, newest first, paginated by limit/offset (defaults 20/0). It serves "Registered user".

You are building "Audit Log Service", an application component. Appends one audit record after every successful mutating request and answers GET /api/audit for the caller's own records. Never invoked for failed or unauthenticated requests. It realizes "Audit Log API". Constrained by "motivation#c-audit-append-only" and "motivation#c-audit-own-only".

"Registered user" is a business actor. An authenticated Conduit user identified by a bearer JWT. Authors and manages their own articles and comments, follows other users, favorites articles, and reviews their own audit trail and their own articles' revision history. It is assigned to "Audit Log API".
