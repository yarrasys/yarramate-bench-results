# Ad-hoc context

Connected neighbourhood of delta#rate-limiter

## Why this exists

Requirement "Per-user mutation rate limit": "Cap an authenticated user at 60 mutating requests (POST, PUT, DELETE) per rolling 60-second window. The request that exceeds the limit receives HTTP 429 with the standard error envelope. GET requests never count, and unauthenticated mutations (register, login) are exempt because there is no user to attribute." Constrained by "motivation#c-rate-limit-threshold".

## The pieces

You are building "Enforce mutation rate limit", an application service. Evaluates the calling Member's rolling 60-second mutation count before HttpApi dispatches a mutating request; rejects the request with HTTP 429 and the standard error envelope once the count would exceed the threshold. Never invoked for GET requests or for unauthenticated register/login. Constrained by "motivation#c-rate-limit-threshold". Owned by "RateLimiterMiddleware".

You are building "RateLimitWindowData", a data object. Per-authenticated-Member rolling count of mutating requests in the current 60-second window. Owned by "RateLimiterMiddleware".

You are building "RateLimiterMiddleware", an application component. Cross-cutting gate that HttpApi's route-and-dispatch invokes before dispatching a mutating request from an authenticated Member, independent of which domain component ultimately handles it. Realizes r-rate-limit. It reads and writes "RateLimitWindowData". It is assigned to "Enforce mutation rate limit". It realizes "Per-user mutation rate limit".
