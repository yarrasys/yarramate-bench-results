# Ad-hoc context

Connected neighbourhood of delta#rate-limit-window-data

## The pieces

You are building "RateLimitWindowData", a data object. Per-authenticated-Member rolling count of mutating requests in the current 60-second window. Owned by "delta#rate-limiter".

You are building "RevisionHistoryComponent", an application component. Captures the article state that ArticlesComponent's update operation is about to replace, and serves the author-only GET /api/articles/{slug}/revisions read. Revisions are deleted when ArticlesComponent deletes the article. Realizes r-revision-history. It reads and writes "RateLimitWindowData".
