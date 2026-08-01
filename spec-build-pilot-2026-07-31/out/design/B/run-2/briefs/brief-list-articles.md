# Ad-hoc context

Connected neighbourhood of platform#list-articles

## The pieces

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It is assigned to "List articles".

You are building "List articles", an application service. Maps to GET /articles (GetArticles). It serves "Guest". Owned by "ArticlesComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "List articles". Owned by "platform#http-api".

"Guest" is a business actor. An unauthenticated visitor. May register, log in, and read public content (articles, profiles, comments, tags). Holds no session and is exempt from mutation rate limiting because there is no user to attribute a mutation to. It is assigned to "List articles".
