# Deviations from handoff/DESIGN.md

No deviations from the design's components, boundaries, or ownership rules.
One implementation choice is worth calling out explicitly even though the
design pre-authorizes it:

- **Database / Persistence Layer** — implemented as in-memory JavaScript
  `Map`/`Set` structures (`src/db.js`) rather than a relational engine. The
  design's "Document-store note" explicitly sanctions a non-relational
  equivalent as long as each "table" keeps the same fields and the component
  boundaries are unchanged, and the task brief allows in-memory storage with
  no persistence-across-restart requirement. Each table in the Data model
  (`users`, `follows`, `articles`, `article_tags`, `favorites`, `comments`,
  `article_revisions`, `audit_log`) maps 1:1 to one `Map`/`Set` in `db.js`,
  and only the corresponding repository module in `src/repositories/`
  touches it — the same "Persistence Layer is the only SQL boundary" rule,
  just without literal SQL. A consequence of this choice: D2's "same
  transaction" requirement for audit writes is satisfied by calling
  `AuditService.record` synchronously, in the same call stack, immediately
  after each mutating service call succeeds — Node's single-threaded
  execution model makes this equivalent to a transaction (no other request
  can interleave between the mutation and the audit write), without needing
  an explicit transaction API.
