# Ad-hoc context

Connected neighbourhood of delta#handle-update-article-request

## The pieces

You are building "API Gateway", an application component. Single HTTP entrypoint. Routes each request to its owning service, and is the only place that renders the GenericErrorModel envelope for 4xx/5xx responses. Runs Auth Middleware then Rate Limiter ahead of any domain service on every request. It is assigned to "Handle Update Article Request" (Receives the request and routes it through Auth Middleware, then Rate Limiter, then Articles Service.).

You are building "Authenticate Request", an application function. Validates the Authorization: Token header and resolves the current user for any endpoint that requires auth. On failure, short-circuits with 401 before Rate Limiter or any domain service runs.

You are building "Handle Update Article Request", an application process. The PUT /articles/:slug request lifecycle, chosen to illustrate the full cross-cutting order because it is the one request every delta requirement touches: authentication, then the rate limit, then the update itself, then both the revision and the audit record. It triggers "Authenticate Request".

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Handle Update Article Request" (The article's author submits PUT /articles/:slug.).
