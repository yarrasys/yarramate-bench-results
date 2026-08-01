# Ad-hoc context

Connected neighbourhood of platform#create-article

## The pieces

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It is assigned to "Create article".

You are building "Create article", an application service. Maps to POST /articles (CreateArticle). It serves "Member". Owned by "ArticlesComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Create article". Owned by "platform#http-api".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "Create article".
