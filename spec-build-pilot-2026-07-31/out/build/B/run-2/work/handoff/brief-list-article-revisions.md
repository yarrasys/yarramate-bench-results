# Ad-hoc context

Connected neighbourhood of delta#list-article-revisions

## The pieces

You are building "List article revisions", an application service. Returns an article's revisions, newest first (revisions[0] is the most recently replaced state). Requires authentication and is restricted to the article's Author; any other caller receives 403. An article never updated has revisionCount 0 and an empty list. Maps to GET /api/articles/{slug}/revisions. It serves "Author". Constrained by "motivation#c-revision-scope". Owned by "RevisionHistoryComponent".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It is assigned to "List article revisions".

"Author" is a business role. The Member who owns the specific article or comment a request acts on. Determined per request by comparing the caller to the resource's stored author, not a persistent designation. Update, delete, and revision-listing operations authorize against this role and return 403 for any other Member. It is assigned to "List article revisions".
