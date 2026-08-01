# Ad-hoc context

Connected neighbourhood of platform#articles

## The pieces

You are building "ArticleData", a data object. Slug, title, description, body, tagList, author reference, and timestamps per article. Owned by "ArticlesComponent".

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It reads and writes "ArticleData". It is assigned to "Create article", "Delete article", "Get feed", "Get article", "List articles", "List tags" and "Update article". It reads "FavoriteData" (Computes favorited and favoritesCount on Article responses.).

You are building "Create article", an application service. Maps to POST /articles (CreateArticle). Owned by "ArticlesComponent".

You are building "Delete article", an application service. Maps to DELETE /articles/{slug} (DeleteArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's delete-revisions-for-article (see delta.yaml). Owned by "ArticlesComponent".

You are building "FavoriteData", a data object. Member-to-article pairs recording who favorited which article. Owned by "platform#favorites".

You are building "Get article", an application service. Maps to GET /articles/{slug} (GetArticle). Owned by "ArticlesComponent".

You are building "Get feed", an application service. Maps to GET /articles/feed (GetArticlesFeed). Owned by "ArticlesComponent".

You are building "List articles", an application service. Maps to GET /articles (GetArticles). Owned by "ArticlesComponent".

You are building "List tags", an application service. Maps to GET /tags (GetTags). Owned by "ArticlesComponent".

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It serves "ArticlesComponent" (Supplies the embedded author Profile (username, bio, image, following) on Article responses.).

You are building "Update article", an application service. Maps to PUT /articles/{slug} (UpdateArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's capture-replaced-revision before the new state is applied (see delta.yaml). Owned by "ArticlesComponent".
