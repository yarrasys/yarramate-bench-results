# Ad-hoc context

Connected neighbourhood of components#tags-service

## Why this exists

Requirement "D1 — per-user mutation rate limit": "Reject the 61st+ mutating (POST/PUT/DELETE) request from the same authenticated user inside any rolling 60-second window with HTTP 429 and the standard error envelope {"errors":{"rate-limit":["too many mutating requests"]}}. GET requests and unauthenticated mutations (register, login) never count toward or trip the limit."

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It serves "Tags Service" (Supplies the article corpus that Tags Service derives its distinct tag list from.).

You are building "Tags Service", an application component. Lists the distinct tags in use. Holds no store of its own; derives the list from Articles Service on every call. It realizes "D1 — per-user mutation rate limit". It is assigned to "Tags".

You are building "Tags", an application service. GET /tags. Read-only, derived from Articles Service; never rate-limited or audited.
