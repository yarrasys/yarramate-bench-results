# Ad-hoc context

Connected neighbourhood of data#article

## The pieces

You are building "Articles Service", an application component. Article authoring (create/update/delete) and browsing (list/get/feed). Owns the article record. Update Article is also the trigger point for Article Revision Service. Depends on Favorites Service for favoritesCount/favorited and on Profiles Service for the embedded author profile. It reads and writes "Article".

You are building "Article", a data object. slug, title, description, body, tagList, author reference, createdAt, updatedAt. Owned by Articles Service. Does not store favoritesCount as a denormalized field — that is read from Favorites Service on every response.
