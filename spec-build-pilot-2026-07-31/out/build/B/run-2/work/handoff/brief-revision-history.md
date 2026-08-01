# Ad-hoc context

Connected neighbourhood of delta#revision-history

## Why this exists

Requirement "Article revision history": "PUT on an article preserves the replaced version as a revision. Revisions are author-only to read and are deleted with the article." Constrained by "motivation#c-revision-scope".

## The pieces

You are building "ArticleRevisionData", a data object. One row per replaced article state: title, description, body, revisedAt, and the article it belongs to. Owned by "RevisionHistoryComponent".

You are building "Capture replaced revision", an application service. Snapshots the article's pre-update title, description, and body as a new revision immediately before ArticlesComponent applies an update. An article updated twice has two revisions. Owned by "RevisionHistoryComponent".

You are building "Delete revisions for article", an application service. Removes every revision belonging to an article when ArticlesComponent deletes that article. Owned by "RevisionHistoryComponent".

You are building "List article revisions", an application service. Returns an article's revisions, newest first (revisions[0] is the most recently replaced state). Requires authentication and is restricted to the article's Author; any other caller receives 403. An article never updated has revisionCount 0 and an empty list. Maps to GET /api/articles/{slug}/revisions. Constrained by "motivation#c-revision-scope". Owned by "RevisionHistoryComponent".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It reads and writes "ArticleRevisionData". It is assigned to "Capture replaced revision", "Delete revisions for article" and "List article revisions". It realizes "Article revision history". It reads "ArticleData" (Resolves the article's author to authorize revision access and to snapshot the title, description, and body being replaced.).

You are building "ArticleData", a data object. Slug, title, description, body, tagList, author reference, and timestamps per article. Owned by "platform#articles".
