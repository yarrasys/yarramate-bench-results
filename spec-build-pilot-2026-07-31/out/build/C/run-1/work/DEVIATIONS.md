# Deviations from the handoff design

None. The implementation follows the component names, boundaries, and
data-ownership rules in `handoff/` as given:

- API Gateway is the sole HTTP entrypoint and the only place that
  renders the `GenericErrorModel` envelope (`src/gateway/apiGateway.js`).
- Auth Middleware runs before Rate Limiter, before any domain service
  (`src/middleware/authMiddleware.js`, `src/middleware/rateLimiter.js`).
- Each service owns exactly the data object(s) the brief assigns it and
  is the only writer of that store: Identity Service (User Account),
  Profiles Service (Follow), Articles Service (Article), Comments
  Service (Comment), Favorites Service (Favorite), Audit Log Service
  (Audit Record, append-only), Article Revision Service (Article
  Revision).
- Cross-service reads follow the declared dependency edges only:
  Articles Service reads Favorites Service (favoritesCount/favorited)
  and Profiles Service (author profile, including username-to-id
  resolution for the `author`/`favorited` filters and the feed's
  followee list — routed through Profiles Service since it already
  depends on Identity Service for account fields, rather than adding a
  new edge from Articles Service to Identity Service). Comments Service
  reads Articles Service (existence check) and Profiles Service
  (commenter profile). Favorites Service reads Articles Service
  (existence check). Tags Service derives its list from Articles
  Service on every call and holds no store of its own.
- Record Audit Entry and Record Article Revision are triggered from
  inside the owning application function (Create/Update/Delete Article,
  Create/Delete Comment, Favorite/Unfavorite Article, Follow/Unfollow
  User, Update Current User), never from the gateway layer directly.
