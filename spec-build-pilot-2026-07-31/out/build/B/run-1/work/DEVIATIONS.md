# Deviations from the handoff design

None. The implementation follows the component names, boundaries, and
data-ownership rules in `handoff/` as given:

- `src/api-gateway` — API Gateway: single HTTP entrypoint, route table,
  GenericErrorModel rendering, and `handleUpdateArticleRequest` (the named
  Handle Update Article Request process). Every other route runs through
  the same generic Auth Middleware → Rate Limiter → domain service sequence
  inline in `src/api-gateway/index.js`.
- `src/auth-middleware` — Authenticate Request.
- `src/rate-limiter` — Enforce Rate Limit / Rate Limit Window (D1).
- `src/identity-service` — User Account; Register & Authenticate; Manage
  Current User (Get/Update Current User).
- `src/articles-service` — Article; Browse Articles; Publish Articles
  (Create/Update/Delete Article). Triggers Article Revision Service and
  Audit Log Service itself, matching the brief.
- `src/comments-service` — Comment; Create/Delete/List Comments.
- `src/favorites-service` — Favorite; Favorite/Unfavorite Article.
- `src/profiles-service` — Follow; Profiles & Following (Get Profile,
  Follow/Unfollow User).
- `src/tags-service` — Tags, derived from Articles Service on every call,
  no store of its own.
- `src/audit-log-service` — Audit Record (D2), append-only.
- `src/article-revision-service` — Article Revision (D3).

One implementation note, not a design deviation: Articles Service and
Favorites Service depend on each other in both directions (as specified in
`handoff/brief-articles-service.md` and `handoff/brief-favorites-service.md`
themselves), which is a circular `require()` in Node's module system. Both
modules populate `module.exports` with `Object.assign` instead of
reassigning it, so the reference each captures mid-load stays valid once
the other finishes loading. This is a Node-specific wiring detail, not a
change to either component's responsibilities or ownership.
