# Deviations from handoff/DESIGN.md

## 1. Persistence Layer storage engine

**Component:** Persistence Layer

**What I did instead:** In-memory JavaScript `Map`/`Set` structures (see
`src/persistence.js`) instead of a relational schema with SQL migrations.
The design states the Persistence Layer is "the only component permitted
to speak SQL (or equivalent) to the datastore," implying a relational
store was assumed.

**Why:** The build brief explicitly permits "in-memory or file-backed
storage... persistence across restarts is not required," and asks the
server not to depend on external services at runtime - a relational
engine would add exactly such a dependency for no required benefit. All
table boundaries and per-entity access patterns from the design's
ownership table are preserved: `src/persistence.js` is still the single
module that touches raw storage, and every table is exposed only through
the narrow accessor object its owning service uses (Feed/Listing Query
Layer remains the one sanctioned exception that reads across tables
directly, per the design). Swapping in a real relational store later
would mean rewriting this one file's internals, not any service.

## 2. Cascade cleanup of favorites/comments on article delete

**Component:** Article Service

**What I did instead:** On `DELETE /api/articles/:slug`, Article Service
calls `favoriteService.deleteAllForArticle(id)` and
`commentService.deleteAllForArticle(id)` before deleting the article row,
in addition to the ArticleRevision cascade the design already specifies
at the Persistence Layer (FK `ON DELETE CASCADE`, implemented in
`persistence.articles.delete`).

**Why:** The design only specifies the revision cascade explicitly; it is
silent on favorites/comments belonging to a deleted article. Leaving
those rows in place would orphan them (e.g. a stale favorite count
surviving in `favoritesByArticleCount`, or a deleted article's comments
still enumerable by internal id) with no test currently catching it. Each
call goes through the owning service's own deletion method (not a direct
table reach-through), so the "only the owning service writes its table"
rule from the design's ownership table still holds.
