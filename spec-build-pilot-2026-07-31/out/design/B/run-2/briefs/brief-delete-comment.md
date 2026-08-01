# Ad-hoc context

Connected neighbourhood of platform#delete-comment

## The pieces

You are building "CommentsComponent", an application component. Owns comments attached to articles. It is assigned to "Delete comment".

You are building "Delete comment", an application service. Maps to DELETE /articles/{slug}/comments/{id} (DeleteArticleComment). Restricted to the comment's Author; any other Member receives 403. It serves "Author". Owned by "CommentsComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Delete comment". Owned by "platform#http-api".

"Author" is a business role. The Member who owns the specific article or comment a request acts on. Determined per request by comparing the caller to the resource's stored author, not a persistent designation. Update, delete, and revision-listing operations authorize against this role and return 403 for any other Member. It is assigned to "Delete comment".
