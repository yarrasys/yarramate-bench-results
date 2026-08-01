# Ad-hoc context

Connected neighbourhood of delta#rate-limiter

## Why this exists

Requirement "Per-user mutation rate limit (D1)": "A signed-in user may perform at most 60 mutating requests (POST, PUT, DELETE) within any rolling 60-second window. GET requests never count. Unauthenticated mutations (register, login) are exempt — they have no user to attribute. The request that exceeds the limit receives HTTP 429 with {"errors":{"rate-limit":["too many mutating requests"]}}. After the window slides past, mutations succeed again."

## The pieces

You are building "Enforce mutation rate limit", an application function. Rejects the current mutating request with 429 if the acting user already has 60 recorded mutation timestamps within the trailing 60 seconds; otherwise records this request's timestamp and lets dispatch continue.

You are building "Rate limit window", a data object. Per-user rolling window of recent mutation timestamps (or an equivalent counter), scoped to the authenticated user, used only to evaluate the 60-per-60s boundary.

You are building "Rate Limiter", an application component. Cross-cutting middleware invoked by the API Gateway (core#api-gateway) before dispatching any mutating (POST/PUT/DELETE) request from an authenticated user. Tracks each user's mutation timestamps in a rolling 60-second window and rejects the request with 429 once the 60th mutation in the window would be exceeded. Unauthenticated mutations and all GET requests bypass it entirely — the Gateway never invokes it for them. It reads and writes "Rate limit window". It is assigned to "Enforce mutation rate limit". It realizes "Per-user mutation rate limit (D1)". Constrained by "motivation#c-rate-window".
