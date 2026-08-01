# Ad-hoc context

Connected neighbourhood of delta#rate-limit-window

## The pieces

You are building "Rate limit window", a data object. Per-user rolling window of recent mutation timestamps (or an equivalent counter), scoped to the authenticated user, used only to evaluate the 60-per-60s boundary.

You are building "Rate Limiter", an application component. Cross-cutting middleware invoked by the API Gateway (core#api-gateway) before dispatching any mutating (POST/PUT/DELETE) request from an authenticated user. Tracks each user's mutation timestamps in a rolling 60-second window and rejects the request with 429 once the 60th mutation in the window would be exceeded. Unauthenticated mutations and all GET requests bypass it entirely — the Gateway never invokes it for them. It reads and writes "Rate limit window". Constrained by "motivation#c-rate-window".
