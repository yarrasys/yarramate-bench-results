# Ad-hoc context

Connected neighbourhood of delta#enforce-mutation-rate-limit

## The pieces

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags.

You are building "Route request", an application function. Resolves an incoming request to its owning domain service and dispatches it, gating mutating requests through the rate limiter first. It triggers "Enforce mutation rate limit" (Every mutating request is gated by the rate limiter before the Gateway dispatches to the owning domain service. GET requests and unauthenticated mutations skip this step entirely.).

You are building "Enforce mutation rate limit", an application function. Rejects the current mutating request with 429 if the acting user already has 60 recorded mutation timestamps within the trailing 60 seconds; otherwise records this request's timestamp and lets dispatch continue. It triggers "Articles API" (Continues to the owning domain service once the request is within the caller's rate limit. Articles is shown as the representative path; the same gate applies analogously to every mutating endpoint on Comments, Profiles, and current-user update.).

You are building "Rate Limiter", an application component. Cross-cutting middleware invoked by the API Gateway (core#api-gateway) before dispatching any mutating (POST/PUT/DELETE) request from an authenticated user. Tracks each user's mutation timestamps in a rolling 60-second window and rejects the request with 429 once the 60th mutation in the window would be exceeded. Unauthenticated mutations and all GET requests bypass it entirely — the Gateway never invokes it for them. It is assigned to "Enforce mutation rate limit". Constrained by "motivation#c-rate-window".
