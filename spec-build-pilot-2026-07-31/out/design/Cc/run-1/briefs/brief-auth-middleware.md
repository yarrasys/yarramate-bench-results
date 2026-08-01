# Ad-hoc context

Connected neighbourhood of components#auth-middleware

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Auth Middleware", an application component. Validates the "Authorization: Token <jwt>" header and resolves the current user, rejecting missing/invalid tokens on endpoints that require auth. Runs before Rate Limiter and before any domain service. It is assigned to "Authenticate Request". It realizes "Implement the pinned OpenAPI surface" (Implements the Token auth scheme required across every protected standard endpoint.).

You are building "Authenticate Request", an application function. Validates the Authorization: Token header and resolves the current user for any endpoint that requires auth. On failure, short-circuits with 401 before Rate Limiter or any domain service runs.
