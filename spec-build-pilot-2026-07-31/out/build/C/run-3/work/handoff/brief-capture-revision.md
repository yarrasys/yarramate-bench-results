# Ad-hoc context

Connected neighbourhood of delta#capture-revision

## The pieces

You are building "Articles API", an application service. List, feed, get, create, update, delete articles; favorite and unfavorite; list tags. It triggers "Capture revision" (Specifically on PUT /api/articles/:slug, the Article Service triggers revision capture before persisting the new state. No other mutation touches the Revision Service.).

You are building "Capture revision", an application function. Copies the article's current title, description, and body into a new revision record, timestamped, before the Article Service overwrites them with the update payload.

You are building "Revision Service", an application component. Invoked by the Article Service (core#article-service) on every PUT /api/articles/:slug, before the new state is applied: captures the article's pre-update title, description, and body as one revision. Answers GET /api/articles/:slug/revisions, author-only. It is assigned to "Capture revision". Constrained by "motivation#c-revision-author-only" and "motivation#c-revision-immutable".
