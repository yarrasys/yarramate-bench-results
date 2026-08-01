# Ad-hoc context

Connected neighbourhood of platform#http-api

## The pieces

You are building "HttpApi", an application component. The single HTTP ingress for every Conduit endpoint. Parses each request, resolves the caller's identity through IdentityComponent when a bearer token is present, and dispatches to the owning domain component. Hosts the mutating-request pipeline: this is where RateLimiterMiddleware and AuditLogComponent (see delta.yaml) attach, independent of which domain component ultimately handles the request. It is assigned to "Route and dispatch request".

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It serves "HttpApi" (Authenticates bearer tokens on behalf of every routed request.).

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. Owned by "HttpApi".
