# Ad-hoc context

Connected neighbourhood of services#get-profile

## The pieces

You are building "Get Profile", an application function.

You are building "Profiles & Following", an application service. GET /profiles/:username (read, auth optional) and POST/DELETE /profiles/:username/follow (write, auth required). The writes are Follow User and Unfollow User, both audited. It comprises "Get Profile".

"Anonymous Visitor" is a business actor. An HTTP caller with no valid JWT: can browse public reads (articles, profiles, comments, tags) but cannot mutate anything, read the feed, or see anyone's audit log or revisions. It is assigned to "Get Profile".
