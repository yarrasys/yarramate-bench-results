# Ad-hoc context

Connected neighbourhood of platform#user-account-data

## The pieces

You are building "IdentityComponent", an application component. Owns registered-user accounts and credentials. Issues and verifies the bearer JWT that identifies every authenticated request. The JWT is a stateless credential; IdentityComponent keeps no server-side session store. It reads and writes "UserAccountData".

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It reads "UserAccountData" (Renders username, bio, and image from the account record without maintaining a copy.).

You are building "UserAccountData", a data object. Username, email, password hash, bio, and image per registered user. Owned by "IdentityComponent".
