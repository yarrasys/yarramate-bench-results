# Ad-hoc context

Connected neighbourhood of platform#favorite-article

## The pieces

You are building "Favorite article", an application service. Maps to POST /articles/{slug}/favorite (CreateArticleFavorite). It serves "Member". Owned by "FavoritesComponent".

You are building "FavoritesComponent", an application component. Owns which members have favorited which articles, and is the source of the favorited and favoritesCount fields on Article responses. It is assigned to "Favorite article".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Favorite article". Owned by "platform#http-api".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "Favorite article".
