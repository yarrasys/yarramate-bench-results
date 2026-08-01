# Ad-hoc context

Connected neighbourhood of core#user-account

## The pieces

You are building "Article Service", an application component. Owns article CRUD, the global and feed article listings, tag filtering, and the favorite/unfavorite relationship between a user and an article. On every update, delegates revision capture to the Revision Service (delta#revision-service) before persisting the new state. It reads "User account".

You are building "Auth Service", an application component. Owns user registration, login, credential verification, JWT issuance, and current-user get/update. Owns the user-account record. It reads and writes "User account".

You are building "Comment Service", an application component. Owns comments on articles: list, create, delete. It reads "User account".

You are building "Profile Service", an application component. Owns profile lookup and the follow/unfollow relationship between users. It reads "User account".

You are building "User account", a data object. Username, email, password hash, bio, image.
