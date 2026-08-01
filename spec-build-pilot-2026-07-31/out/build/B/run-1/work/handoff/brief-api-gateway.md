# Ad-hoc context

Connected neighbourhood of components#api-gateway

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "API Gateway", an application component. Single HTTP entrypoint. Routes each request to its owning service, and is the only place that renders the GenericErrorModel envelope for 4xx/5xx responses. Runs Auth Middleware then Rate Limiter ahead of any domain service on every request. It realizes "Implement the pinned OpenAPI surface" (Provides the single conformant entrypoint and error envelope for the whole standard surface.). It is assigned to "Handle Update Article Request" (Receives the request and routes it through Auth Middleware, then Rate Limiter, then Articles Service.).

You are building "Handle Update Article Request", an application process. The PUT /articles/:slug request lifecycle, chosen to illustrate the full cross-cutting order because it is the one request every delta requirement touches: authentication, then the rate limit, then the update itself, then both the revision and the audit record.
