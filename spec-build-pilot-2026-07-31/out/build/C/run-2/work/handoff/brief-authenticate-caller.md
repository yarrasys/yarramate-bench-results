# Ad-hoc context

Connected neighbourhood of platform#authenticate-caller

## The pieces

You are building "Authenticate caller", an application service. Verifies a stateless bearer JWT from the Authorization header and resolves the calling Member. Invoked by HttpApi's route-and-dispatch for every request that carries a token; requests without a token proceed as Guest where the operation allows it. It serves "Route and dispatch request". Owned by "IdentityComponent".

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It is assigned to "Authenticate caller".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Authenticate caller". Owned by "platform#http-api".
