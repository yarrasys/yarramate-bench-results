# Ad-hoc context

Connected neighbourhood of platform#login

## The pieces

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It is assigned to "Login".

You are building "Login", an application service. Authenticates email and password and returns the user with an issued token. Maps to POST /users/login (Login). It serves "Guest". Owned by "IdentityComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Login". Owned by "platform#http-api".

"Guest" is a business actor. An unauthenticated visitor. May register, log in, and read public content (articles, profiles, comments, tags). Holds no session and is exempt from mutation rate limiting because there is no user to attribute a mutation to. It is assigned to "Login".
