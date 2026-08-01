# Ad-hoc context

Connected neighbourhood of platform#get-profile

## The pieces

You are building "Get profile", an application service. Maps to GET /profiles/{username} (GetProfileByUsername). It serves "Guest". Owned by "ProfileComponent".

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It is assigned to "Get profile".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Get profile". Owned by "platform#http-api".

"Guest" is a business actor. An unauthenticated visitor. May register, log in, and read public content (articles, profiles, comments, tags). Holds no session and is exempt from mutation rate limiting because there is no user to attribute a mutation to. It is assigned to "Get profile".
