# Deviations from the handoff design

## API Gateway — comment cleanup on article delete

**What the design says:** Comments Service "depends on Articles Service to
confirm the target article exists" (one-directional: Comments -> Articles).
The design doesn't say who is responsible for deleting an article's
comments when the article itself is deleted.

**What I did instead:** Rather than having Articles Service call into
Comments Service directly (which would create a dependency cycle, since
Comments Service already depends on Articles Service to validate that a
slug exists), the `DELETE /api/articles/:slug` route handler in the API
Gateway (`src/gateway/routes.js`) calls `articlesService.deleteArticle(...)`
and then `commentsService.deleteForArticle(...)` as two sequential steps.
Article Revision Service and Favorites Service cleanup stay inside
`articlesService.deleteArticle` itself, since neither of those components
depends back on Articles Service, so no cycle risk exists there.

**Why:** Preserves the one-directional dependency the design states for
Comments Service, while still fulfilling the implicit expectation that
deleting an article doesn't leave orphaned comments behind. This is not
exercised by the conformance suite (no test re-creates a deleted slug or
inspects orphaned comments); it's a data-hygiene choice, not a
spec-mandated behavior.
