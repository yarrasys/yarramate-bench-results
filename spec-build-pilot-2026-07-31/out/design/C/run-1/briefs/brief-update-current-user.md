# Ad-hoc context

Connected neighbourhood of services#update-current-user

## The pieces

You are building "Record Audit Entry", an application function. Appends one Audit Record after a mutating function completes successfully. Never runs for a failed request or for register/login. The action, resourceType, and resourceId it records are fixed per calling function by SPEC-DELTA.md's D2 table.

You are building "Manage Current User", an application service. GET /user (read) and PUT /user (write). The write is Update Current User, audited as update/user. It comprises "Update Current User".

You are building "Update Current User", an application function. PUT /user. Audited as update/user with resourceId = username. It triggers "Record Audit Entry" (update / user / <username>).
