# Ad-hoc context

Connected neighbourhood of platform#favorites

## The pieces

You are building "ArticleData", a data object. Slug, title, description, body, tagList, author reference, and timestamps per article. Owned by "platform#articles".

You are building "Favorite article", an application service. Maps to POST /articles/{slug}/favorite (CreateArticleFavorite). Owned by "FavoritesComponent".

You are building "FavoriteData", a data object. Member-to-article pairs recording who favorited which article. Owned by "FavoritesComponent".

You are building "FavoritesComponent", an application component. Owns which members have favorited which articles, and is the source of the favorited and favoritesCount fields on Article responses. It reads and writes "FavoriteData". It is assigned to "Favorite article" and "Unfavorite article". It reads "ArticleData" (Confirms the target article exists before recording a favorite.).

You are building "Unfavorite article", an application service. Maps to DELETE /articles/{slug}/favorite (DeleteArticleFavorite). Owned by "FavoritesComponent".
