# Ad-hoc context

Connected neighbourhood of core#route-request

## The pieces

You are building "API Gateway", an application component. The single HTTP entrypoint for every /api request. Verifies the bearer token when present and routes to the owning domain service. For mutating requests it brackets dispatch with the Rate Limiter (delta#rate-limiter) beforehand and the Audit Log Service (delta#audit-log-service) after success, so no domain service reimplements either cross-cutting concern itself. It is assigned to "Route request".

You are building "Route request", an application function. Resolves an incoming request to its owning domain service and dispatches it, gating mutating requests through the rate limiter first. It triggers "Enforce mutation rate limit" (Every mutating request is gated by the rate limiter before the Gateway dispatches to the owning domain service. GET requests and unauthenticated mutations skip this step entirely.).

You are building "Enforce mutation rate limit", an application function. Rejects the current mutating request with 429 if the acting user already has 60 recorded mutation timestamps within the trailing 60 seconds; otherwise records this request's timestamp and lets dispatch continue.
