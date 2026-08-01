# Ad-hoc context

Connected neighbourhood of platform#unfollow-user

## The pieces

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It is assigned to "Unfollow user".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Unfollow user". Owned by "platform#http-api".

You are building "Unfollow user", an application service. Maps to DELETE /profiles/{username}/follow (UnfollowUserByUsername). It serves "Member". Owned by "ProfileComponent".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "Unfollow user".
