# Ad-hoc context

Connected neighbourhood of components#identity-service

## Why this exists

Requirement "Implement the pinned OpenAPI surface": "Implement every path, method, request/response schema, and status code in spec/openapi.yml, and pass spec/hurl/*.hurl unmodified."

## The pieces

You are building "Identity Service", an application component. Registration, login, and the current user's own account (get/update). Owns the user account record. Update Current User is the one mutation this component performs, and it is audited. It realizes "Implement the pinned OpenAPI surface". It reads and writes "User Account". It is assigned to "Manage Current User" and "Register & Authenticate".

You are building "User Account", a data object. username, email, password hash, bio, image. Owned by Identity Service.

You are building "Manage Current User", an application service. GET /user (read) and PUT /user (write). The write is Update Current User, audited as update/user.

You are building "Register & Authenticate", an application service. POST /users (register) and POST /users/login. Neither counts toward the rate limit (no authenticated user yet) nor is audited (not in the D2 action table).
