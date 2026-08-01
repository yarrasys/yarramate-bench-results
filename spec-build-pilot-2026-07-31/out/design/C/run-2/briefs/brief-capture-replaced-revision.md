# Ad-hoc context

Connected neighbourhood of delta#capture-replaced-revision

## The pieces

You are building "Capture replaced revision", an application service. Snapshots the article's pre-update title, description, and body as a new revision immediately before ArticlesComponent applies an update. An article updated twice has two revisions. It serves "Update article". Owned by "RevisionHistoryComponent".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It is assigned to "Capture replaced revision".

You are building "Update article", an application service. Maps to PUT /articles/{slug} (UpdateArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's capture-replaced-revision before the new state is applied (see delta.yaml). It triggers "Capture replaced revision" (Runs before the update is applied, snapshotting the state being replaced.). Owned by "platform#articles".
