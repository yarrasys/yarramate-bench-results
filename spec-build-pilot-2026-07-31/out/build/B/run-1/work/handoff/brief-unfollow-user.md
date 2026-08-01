# Ad-hoc context

Connected neighbourhood of services#unfollow-user

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Profiles & Following", an application service. GET /profiles/:username (read, auth optional) and POST/DELETE /profiles/:username/follow (write, auth required). The writes are Follow User and Unfollow User, both audited. It comprises "Unfollow User".

You are building "Unfollow User", an application function. DELETE /profiles/:username/follow. Audited as unfollow/profile with resourceId = username. It triggers "Record Audit Entry" (unfollow / profile / <username>).
