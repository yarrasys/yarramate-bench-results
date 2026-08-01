# Ad-hoc context

Connected neighbourhood of platform#favorite-data

## The pieces

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It reads "FavoriteData" (Computes favorited and favoritesCount on Article responses.).

You are building "FavoriteData", a data object. Member-to-article pairs recording who favorited which article. Owned by "FavoritesComponent".

You are building "FavoritesComponent", an application component. Owns which members have favorited which articles, and is the source of the favorited and favoritesCount fields on Article responses. It reads and writes "FavoriteData".
