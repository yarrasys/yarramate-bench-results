# Ad-hoc context

Connected neighbourhood of delta#authenticate-request

## The pieces

You are building "Auth Middleware", an application component. Validates the "Authorization: Token <jwt>" header and resolves the current user, rejecting missing/invalid tokens on endpoints that require auth. Runs before Rate Limiter and before any domain service. It is assigned to "Authenticate Request".

You are building "Authenticate Request", an application function. Validates the Authorization: Token header and resolves the current user for any endpoint that requires auth. On failure, short-circuits with 401 before Rate Limiter or any domain service runs. It triggers "Enforce Rate Limit".

You are building "Enforce Rate Limit", an application function. Runs only for an authenticated mutating (POST/PUT/DELETE) request, after Authenticate Request succeeds. Counts against the caller's Rate Limit Window; the 61st request inside a rolling 60 seconds gets 429 with the rate-limit error envelope instead of reaching the domain service. Registration and login never reach this function — they are unauthenticated.

You are building "Handle Update Article Request", an application process. The PUT /articles/:slug request lifecycle, chosen to illustrate the full cross-cutting order because it is the one request every delta requirement touches: authentication, then the rate limit, then the update itself, then both the revision and the audit record. It triggers "Authenticate Request".
