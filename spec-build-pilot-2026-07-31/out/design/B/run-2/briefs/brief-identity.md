# Ad-hoc context

Connected neighbourhood of platform#identity

## The pieces

You are building "Authenticate caller", an application service. Verifies a stateless bearer JWT from the Authorization header and resolves the calling Member. Invoked by HttpApi's route-and-dispatch for every request that carries a token; requests without a token proceed as Guest where the operation allows it. Owned by "IdentityComponent".

You are building "Get current user", an application service. Maps to GET /user (GetCurrentUser). Owned by "IdentityComponent".

You are building "HttpApi", an application component. The single HTTP ingress for every Conduit endpoint. Parses each request, resolves the caller's identity through IdentityComponent when a bearer token is present, and dispatches to the owning domain component. Hosts the mutating-request pipeline: this is where RateLimiterMiddleware and AuditLogComponent (see delta.yaml) attach, independent of which domain component ultimately handles the request.

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It reads and writes "UserAccountData". It is assigned to "Authenticate caller", "Get current user", "Login", "Register user" and "Update current user". It serves "HttpApi" (Authenticates bearer tokens on behalf of every routed request.).

You are building "Login", an application service. Authenticates email and password and returns the user with an issued token. Maps to POST /users/login (Login). Owned by "IdentityComponent".

You are building "Register user", an application service. Creates a new account and returns it with an issued token. Maps to POST /users (CreateUser). Owned by "IdentityComponent".

You are building "Update current user", an application service. Maps to PUT /user (UpdateCurrentUser). Owned by "IdentityComponent".

You are building "UserAccountData", a data object. Username, email, password hash, bio, and image per registered user. Owned by "IdentityComponent".
