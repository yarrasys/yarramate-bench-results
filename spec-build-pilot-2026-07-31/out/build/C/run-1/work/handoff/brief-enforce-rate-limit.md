# Ad-hoc context

Connected neighbourhood of delta#enforce-rate-limit

## The pieces

You are building "Rate Limiter", an application component. Enforces D1: at most 60 mutating (POST/PUT/DELETE) requests per authenticated user per rolling 60-second window. Only applies once a request has an authenticated user; registration and login pass through untouched. Runs after Auth Middleware and before the domain service. It is assigned to "Enforce Rate Limit".

You are building "Rate Limit Window", a data object. Per-user record of mutating-request timestamps (or count) used to evaluate the rolling 60-second/60-request boundary. Owned by Rate Limiter; holds no domain data, only counters.

You are building "Authenticate Request", an application function. Validates the Authorization: Token header and resolves the current user for any endpoint that requires auth. On failure, short-circuits with 401 before Rate Limiter or any domain service runs. It triggers "Enforce Rate Limit".

You are building "Enforce Rate Limit", an application function. Runs only for an authenticated mutating (POST/PUT/DELETE) request, after Authenticate Request succeeds. Counts against the caller's Rate Limit Window; the 61st request inside a rolling 60 seconds gets 429 with the rate-limit error envelope instead of reaching the domain service. Registration and login never reach this function — they are unauthenticated. It reads and writes "Rate Limit Window". It triggers "Update Article".

You are building "Update Article", an application function. PUT /articles/:slug. Audited as update/article with resourceId = slug. Triggers Record Article Revision with the state being replaced, before the update is applied.
