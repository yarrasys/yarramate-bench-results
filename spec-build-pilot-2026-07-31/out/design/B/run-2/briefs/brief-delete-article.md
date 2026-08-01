# Ad-hoc context

Connected neighbourhood of platform#delete-article

## The pieces

You are building "Delete revisions for article", an application service. Removes every revision belonging to an article when ArticlesComponent deletes that article. It serves "Delete article". Owned by "delta#revision-history".

You are building "ArticlesComponent", an application component. Owns article content. Provides authoring, listing, feed, and tag-listing behavior. Tags are derived from the tagList values already stored on articles; there is no separate tag store or TagsComponent. It is assigned to "Delete article".

You are building "Delete article", an application service. Maps to DELETE /articles/{slug} (DeleteArticle). Restricted to the article's Author; any other Member receives 403. Triggers RevisionHistoryComponent's delete-revisions-for-article (see delta.yaml). It triggers "Delete revisions for article". It serves "Author". Owned by "ArticlesComponent".

You are building "Route and dispatch request", an application process. Parses an incoming HTTP request, resolves identity via authenticate-caller when a bearer token is present, and triggers the domain service that owns the operation. It triggers "Delete article". Owned by "platform#http-api".

"Author" is a business role. The Member who owns the specific article or comment a request acts on. Determined per request by comparing the caller to the resource's stored author, not a persistent designation. Update, delete, and revision-listing operations authorize against this role and return 403 for any other Member. It is assigned to "Delete article".
