# Ad-hoc context

Connected neighbourhood of services#profiles

## The pieces

You are building "Profiles Service", an application component. Public profile lookup and the follow/unfollow relationship between users. Owns the follow edge; depends on Identity Service's account fields (username, bio, image) to render a profile. It is assigned to "Profiles & Following".

You are building "Follow User", an application function. POST /profiles/:username/follow. Audited as follow/profile with resourceId = username.

You are building "Get Profile", an application function.

You are building "Profiles & Following", an application service. GET /profiles/:username (read, auth optional) and POST/DELETE /profiles/:username/follow (write, auth required). The writes are Follow User and Unfollow User, both audited. It comprises "Follow User", "Get Profile" and "Unfollow User". It serves "Registered User". It serves "Anonymous Visitor" (Get profile only — follow/unfollow require auth.).

You are building "Unfollow User", an application function. DELETE /profiles/:username/follow. Audited as unfollow/profile with resourceId = username.

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions.

"Registered User" is a business actor. An HTTP caller holding a valid JWT issued by Identity Service: has every capability of an Anonymous Visitor, plus authoring articles and comments, favoriting, following, reading the feed, and reading their own audit log and their own authored articles' revisions. It is assigned to "Profiles & Following".
