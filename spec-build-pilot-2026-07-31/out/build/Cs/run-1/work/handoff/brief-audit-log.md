# Ad-hoc context

Connected neighbourhood of services#audit-log

## The pieces

You are building "Audit Log Service", an application component. D2. Owns the append-only audit record store. Every other domain component triggers it after a successful mutation; it never accepts a write except through that trigger. Exposes the caller's own records via GET /api/audit. It is assigned to "Audit Log".

You are building "Audit Log", an application service. GET /api/audit (D2). Read-only, auth required, returns only the caller's own records. It serves "Registered User".

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Audit Log".
