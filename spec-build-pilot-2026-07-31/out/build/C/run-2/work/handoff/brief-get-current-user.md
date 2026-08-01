# Ad-hoc context

Connected neighbourhood of platform#get-current-user

## The pieces

You are building "Get current user", an application service. Maps to GET /user (GetCurrentUser). It serves "Member". Owned by "IdentityComponent".

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It is assigned to "Get current user".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Get current user". Owned by "platform#http-api".

"Member" is a business actor. An authenticated, registered user identified by a bearer JWT. The subject of mutation rate limiting, the actor recorded in the audit log, and the caller whose own audit records and article revisions (when Author) are returned. It is assigned to "Get current user".
