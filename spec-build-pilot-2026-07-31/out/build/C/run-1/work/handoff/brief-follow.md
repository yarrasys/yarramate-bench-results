# Ad-hoc context

Connected neighbourhood of data#follow

## The pieces

You are building "Profiles Service", an application component. Public profile lookup and the follow/unfollow relationship between users. Owns the follow edge; depends on Identity Service's account fields (username, bio, image) to render a profile. It reads and writes "Follow".

You are building "Follow", a data object. A directed follower -> followee edge between two user accounts. Owned by Profiles Service.
