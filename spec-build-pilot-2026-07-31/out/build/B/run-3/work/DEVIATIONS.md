# Deviations from the handoff design

## 1. Article Service / Comment Service read "Follow relationship"

**What I did instead:** `article-service.js` and `comment-service.js` call
`profile-service.toProfile(user, viewerId)` to compute the `following` flag
on every embedded author profile, which means they read Profile Service's
"Follow relationship" data (indirectly, through Profile Service's own read
function — they never touch its store directly).

**Why:** The handoff briefs for Article Service and Comment Service list
"reads User account" but not Profile Service. The OpenAPI `Profile` schema,
however, requires `following` on every embedded author (in articles,
comments, and profile responses), and only Profile Service owns the data
needed to compute it. I extended the existing "reads X via the owning
service's exported function" pattern (already used for User account) to
cover this, rather than duplicating follow-relationship state inside
Article/Comment Service.

## 2. Article Service cascades comment deletion

**What I did instead:** On `DELETE /api/articles/:slug`, Article Service
calls `comment-service.deleteAllForArticle(slug)` in addition to
`revision-service.deleteAllForArticle(slug)`.

**Why:** The design explicitly specifies the revision cascade ("deleting an
article deletes its revisions") but is silent on comments. Leaving orphaned
comments behind after an article is deleted seemed like an oversight rather
than an intended omission, so Article Service also triggers comment cleanup
on delete. Nothing in `spec/hurl` or `spec/delta-hurl` exercises this path
either way.
