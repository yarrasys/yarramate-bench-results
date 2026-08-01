# Ad-hoc context

Connected neighbourhood of data#user-account

## The pieces

You are building "Identity Service", an application component. Registration, login, and the current user's own account (get/update). Owns the user account record. Update Current User is the one mutation this component performs, and it is audited. It reads and writes "User Account".

You are building "User Account", a data object. username, email, password hash, bio, image. Owned by Identity Service.
