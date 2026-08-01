# Ad-hoc context

Connected neighbourhood of services#manage-account

## The pieces

You are building "Identity Service", an application component. Registration, login, and the current user's own account (get/update). Owns the user account record. Update Current User is the one mutation this component performs, and it is audited. It is assigned to "Manage Current User".

You are building "Get Current User", an application function.

You are building "Manage Current User", an application service. GET /user (read) and PUT /user (write). The write is Update Current User, audited as update/user. It comprises "Get Current User" and "Update Current User". It serves "Registered User".

You are building "Update Current User", an application function. PUT /user. Audited as update/user with resourceId = username.

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Manage Current User".
