# Ad-hoc context

Connected neighbourhood of platform#profile

## The pieces

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent.

You are building "CommentsComponent", an application component. Owns comments attached to articles.

You are building "FollowData", a data object. Follower-to-followee pairs recording who follows whom. Owned by "ProfileComponent".

You are building "Follow user", an application service. Maps to POST /profiles/{username}/follow (FollowUserByUsername). Owned by "ProfileComponent".

You are building "Get profile", an application service. Maps to GET /profiles/{username} (GetProfileByUsername). Owned by "ProfileComponent".

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It reads and writes "FollowData". It is assigned to "Follow user", "Get profile" and "Unfollow user". It reads "UserAccountData" (Renders username, bio, and image from the account record without maintaining a copy.). It serves "ArticlesComponent" (Supplies the embedded author Profile (username, bio, image, following) on Article responses.). It serves "CommentsComponent" (Supplies the embedded author Profile on Comment responses.).

You are building "Unfollow user", an application service. Maps to DELETE /profiles/{username}/follow (UnfollowUserByUsername). Owned by "ProfileComponent".

You are building "UserAccountData", a data object. Username, email, password hash, bio, and image per registered user. Owned by "platform#identity".
