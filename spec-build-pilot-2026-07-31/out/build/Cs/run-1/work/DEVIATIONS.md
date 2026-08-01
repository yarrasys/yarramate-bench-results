# Deviations from the handoff design

The implementation follows `handoff/brief-target.md`'s component list, data
ownership, and cross-cutting order (Auth Middleware -> Rate Limiter -> domain
service) directly: each component in the design has a corresponding module
under `src/` (`src/services/*Service.js` for data-owning services,
`src/authMiddleware.js` / `src/rateLimiter.js` / `src/apiGateway.js` for the
cross-cutting components). Three points needed a judgment call:

1. **Mislabeled "serves" edges in brief-target.md, interpreted by evident
   intent.** The text has two edges that look like a graph-generation
   artifact: "Articles Service ... serves 'Favorites Service' (Confirms the
   target article exists before a comment is read, created, or deleted.)"
   and "serves 'Tags Service' (Confirms the target article exists before it
   is favorited or unfavorited.)". Read literally these attribute
   comment-existence checks to Favorites Service and favorite-existence
   checks to Tags Service. I implemented the evidently intended relationship
   instead: Articles Service confirms article existence before both
   comment and favorite operations, and separately supplies the article
   corpus Tags Service derives its tag list from.

2. **Article-existence and author-only checks for Favorites and Article
   Revision Service run at the API Gateway route layer, not inside the peer
   service.** Data ownership is unaffected -- Favorites Service still
   exclusively owns the Favorite relation, and Article Revision Service still
   exclusively owns the Article Revision store, each keyed only by slug. But
   having Favorites Service call into Articles Service to check existence,
   while Articles Service also calls into Favorites Service (for
   favoritesCount/favorited on every article response), would create a
   circular module dependency; the same is true for an author-only check
   living inside Article Revision Service while Articles Service also calls
   Article Revision Service to record/delete revisions. Both checks
   (`articlesService.assertExists` before favorite/unfavorite,
   `articlesService.getAuthorUsername` before exposing revisions) are
   instead performed by the route handler in `src/apiGateway.js`, which is
   the natural composition point for a cross-service precondition.

3. **The named "application functions" (Create Article, Update Article,
   Favorite Article, Follow User, Update Current User, etc.) are methods on
   their owning service module rather than one file per function.** Each
   still does exactly what its brief says -- e.g. `articlesService.js`'s
   `updateArticle` records the pre-update revision via Article Revision
   Service and then calls Audit Log Service itself, matching "Update Article
   ... triggers Record Audit Entry" / "triggers Record Article Revision" --
   this is a file-layout simplification, not a change in who owns data or
   who triggers whom.
