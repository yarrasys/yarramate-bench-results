# Ad-hoc context

Connected neighbourhood of delta#article-revision-data

## The pieces

You are building "ArticleRevisionData", a data object. One row per replaced article state: title, description, body, revisedAt, and the article it belongs to. Owned by "RevisionHistoryComponent".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It reads and writes "ArticleRevisionData".
