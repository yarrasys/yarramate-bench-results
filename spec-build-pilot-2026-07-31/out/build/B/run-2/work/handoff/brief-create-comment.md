# Ad-hoc context

Connected neighbourhood of platform#create-comment

## The pieces

You are building "CommentsComponent", an application component. Owns comments attached to articles. It is assigned to "Create comment".

You are building "Create comment", an application service. Maps to POST /articles/{slug}/comments (CreateArticleComment). It serves "Member". Owned by "CommentsComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Create comment". Owned by "platform#http-api".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "Create comment".
