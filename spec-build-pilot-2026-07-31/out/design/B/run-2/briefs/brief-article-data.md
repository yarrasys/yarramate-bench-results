# Ad-hoc context

Connected neighbourhood of platform#article-data

## The pieces

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It reads "ArticleData" (Resolves the article's author to authorize revision access and to snapshot the title, description, and body being replaced.).

You are building "ArticleData", a data object. Slug, title, description, body, tagList, author reference, and timestamps per article. Owned by "ArticlesComponent".

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It reads and writes "ArticleData".

You are building "CommentsComponent", an application component. Owns comments attached to articles. It reads "ArticleData" (Validates that the parent article exists and resolves its slug.).

You are building "FavoritesComponent", an application component. Owns which members have favorited which articles, and is the source of the favorited and favoritesCount fields on Article responses. It reads "ArticleData" (Confirms the target article exists before recording a favorite.).
