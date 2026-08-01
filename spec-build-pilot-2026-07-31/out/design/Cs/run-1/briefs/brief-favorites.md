# Ad-hoc context

Connected neighbourhood of services#favorites

## The pieces

You are building "Favorites Service", an application component. Favorite/unfavorite an article. Owns the favorite relation (user x article) as its own store, kept separate from the article record so Articles Service always reads it rather than trusting a denormalized counter. It is assigned to "Favorites".

You are building "Favorite Article", an application function. POST /articles/:slug/favorite. Audited as favorite/article with resourceId = slug.

You are building "Favorites", an application service. POST/DELETE /articles/:slug/favorite. Favorite Article and Unfavorite Article, both audited. It comprises "Favorite Article" and "Unfavorite Article". It serves "Registered User".

You are building "Unfavorite Article", an application function. DELETE /articles/:slug/favorite. Audited as unfavorite/article with resourceId = slug.

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Favorites".
