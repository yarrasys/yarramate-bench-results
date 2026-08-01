# Ad-hoc context

Connected neighbourhood of platform#unfavorite-article

## The pieces

You are building "FavoritesComponent", an application component. Owns which members have favorited which articles, and is the source of the favorited and favoritesCount fields on Article responses. It is assigned to "Unfavorite article".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Unfavorite article". Owned by "platform#http-api".

You are building "Unfavorite article", an application service. Maps to DELETE /articles/{slug}/favorite (DeleteArticleFavorite). It serves "Member". Owned by "FavoritesComponent".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "Unfavorite article".
