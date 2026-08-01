# Ad-hoc context

Connected neighbourhood of core#api-gateway

## The pieces

You are building "API Gateway", an application component. The single HTTP entrypoint for every /api request. Verifies the bearer token when present and routes to the owning domain service. For mutating requests it brackets dispatch with the Rate Limiter (delta#rate-limiter) beforehand and the Audit Log Service (delta#audit-log-service) after success, so no domain service reimplements either cross-cutting concern itself. It is assigned to "Route request".

You are building "Route request", an application function. Resolves an incoming request to its owning domain service and dispatches it, gating mutating requests through the rate limiter first.
