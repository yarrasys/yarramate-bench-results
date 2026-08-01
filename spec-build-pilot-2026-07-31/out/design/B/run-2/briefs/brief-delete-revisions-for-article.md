# Ad-hoc context

Connected neighbourhood of delta#delete-revisions-for-article

## The pieces

You are building "Delete revisions for article", an application service. Removes every revision belonging to an article when ArticlesComponent deletes that article. It serves "Delete article". Owned by "RevisionHistoryComponent".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It is assigned to "Delete revisions for article".

You are building "Delete article", an application service. Maps to DELETE /articles/{slug} (DeleteArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's delete-revisions-for-article (see delta.yaml). It triggers "Delete revisions for article". Owned by "platform#articles".
