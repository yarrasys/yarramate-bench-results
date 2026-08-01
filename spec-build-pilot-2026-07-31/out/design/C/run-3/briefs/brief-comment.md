# Ad-hoc context

Connected neighbourhood of core#comment

## The pieces

You are building "Article Service", an application component. Owns article CRUD, the global and feed article listings, tag filtering, and the favorite/unfavorite relationship between a user and an article. On every update, delegates revision capture to the Revision Service (delta#revision-service) before persisting the new state. It reads and writes "Comment".

You are building "Comment", a data object. Body, author, article, createdAt, updatedAt.
