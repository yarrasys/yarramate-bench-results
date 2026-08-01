# Ad-hoc context

Connected neighbourhood of delta#enforce-rate-limit

## The pieces

You are building "Enforce mutation rate limit", an application service. Evaluates the calling Member's rolling 60-second mutation count before HttpApi dispatches a mutating request; rejects the request with HTTP 429 and the standard error envelope once the count would exceed the threshold. Never invoked for GET requests or for unauthenticated register/login. It serves "Route and dispatch request". Constrained by "motivation#c-rate-limit-threshold". Owned by "RateLimiterMiddleware".

You are building "RateLimiterMiddleware", an application component. Cross-cutting gate that HttpApi's route-and-dispatch invokes before dispatching a mutating request from an authenticated Member, independent of which domain component ultimately handles it. Realizes r-rate-limit. It is assigned to "Enforce mutation rate limit".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Enforce mutation rate limit" (Only for a mutating request (POST, PUT, DELETE) from an authenticated Member; unauthenticated mutations (register, login) and all GET requests skip this step.). Owned by "platform#http-api".
