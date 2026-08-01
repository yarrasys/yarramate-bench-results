# Ad-hoc context

Connected neighbourhood of platform#list-comments

## The pieces

You are building "CommentsComponent", an application component. Owns comments attached to articles. It is assigned to "List comments".

You are building "List comments", an application service. Maps to GET /articles/{slug}/comments (GetArticleComments). It serves "Guest". Owned by "CommentsComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "List comments". Owned by "platform#http-api".

"Guest" is a business actor. An unauthenticated visitor. May register, log in, and read public content (articles, profiles, comments, tags). Holds no session and is exempt from mutation rate limiting because there is no user to attribute a mutation to. It is assigned to "List comments".
