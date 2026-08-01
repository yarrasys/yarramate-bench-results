# Ad-hoc context

Connected neighbourhood of services#favorite-article

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Favorite Article", an application function. POST /articles/:slug/favorite. Audited as favorite/article with resourceId = slug. It triggers "Record Audit Entry" (favorite / article / <slug>).

You are building "Favorites", an application service. POST/DELETE /articles/:slug/favorite. Favorite Article and Unfavorite Article, both audited. It comprises "Favorite Article".
