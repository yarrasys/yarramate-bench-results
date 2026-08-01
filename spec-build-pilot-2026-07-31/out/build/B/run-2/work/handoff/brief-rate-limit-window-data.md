# Ad-hoc context

Connected neighbourhood of delta#rate-limit-window-data

## The pieces

You are building "RateLimitWindowData", a data object. Per-authenticated-Member rolling count of mutating requests in the current 60-second window. Owned by "RateLimiterMiddleware".

You are building "RateLimiterMiddleware", an application component. Cross-cutting gate that HttpApi's route-and-dispatch invokes before dispatching a mutating request from an authenticated Member, independent of which domain component ultimately handles it. Realizes r-rate-limit. It reads and writes "RateLimitWindowData".
