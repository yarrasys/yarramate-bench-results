# Ad-hoc context

Connected neighbourhood of services#follow-user

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Follow User", an application function. POST /profiles/:username/follow. Audited as follow/profile with resourceId = username. It triggers "Record Audit Entry" (follow / profile / <username>).

You are building "Profiles & Following", an application service. GET /profiles/:username (read, auth optional) and POST/DELETE /profiles/:username/follow (write, auth required). The writes are Follow User and Unfollow User, both audited. It comprises "Follow User".
