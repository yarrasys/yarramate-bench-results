# Ad-hoc context

Connected neighbourhood of platform#update-article

## The pieces

You are building "Capture replaced revision", an application service. Snapshots the article's pre-update title, description, and body as a new revision immediately before ArticlesComponent applies an update. An article updated twice has two revisions. It serves "Update article". Owned by "delta#revision-history".

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It is assigned to "Update article".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Update article". Owned by "platform#http-api".

You are building "Update article", an application service. Maps to PUT /articles/{slug} (UpdateArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's capture-replaced-revision before the new state is applied (see delta.yaml). It serves "Author". It triggers "Capture replaced revision" (Runs before the update is applied, snapshotting the state being replaced.). Owned by "ArticlesComponent".

"Author" is a business role. The Member who owns the specific article or comment a request acts on. Determined per request by comparing the caller to the resource's stored author, not a persistent designation. Update, delete, and revision-listing operations authorize against this role and return 403 for any other Member. It is assigned to "Update article".
