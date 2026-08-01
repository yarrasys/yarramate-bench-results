# Ad-hoc context

Connected neighbourhood of delta#article-revision-data

## The pieces

You are building "ArticleRevisionData", a data object. One row per replaced article state: title, description, body, revisedAt, and the article it belongs to. Owned by "delta#revision-history".

You are building "AuditLogComponent", an application component. Cross-cutting recorder that HttpApi's route-and-dispatch invokes after a mutating request succeeds, independent of which domain component handled it. Also serves the caller-scoped GET /api/audit read. Realizes r-audit-log. It reads and writes "ArticleRevisionData".
