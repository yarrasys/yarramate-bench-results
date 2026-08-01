# Ad-hoc context

Connected neighbourhood of services#register-and-authenticate

## The pieces

You are building "Identity Service", an application component. Registration, login, and the current user's own account (get/update). Owns the user account record. Update Current User is the one mutation this component performs, and it is audited. It is assigned to "Register & Authenticate".

You are building "Register & Authenticate", an application service. POST /users (register) and POST /users/login. Neither counts toward the rate limit (no authenticated user yet) nor is audited (not in the D2 action table). It serves "Anonymous Visitor".

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions. It is assigned to "Register & Authenticate".
