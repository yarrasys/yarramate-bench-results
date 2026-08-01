# Ad-hoc context

Connected neighbourhood of platform#comments

## The pieces

You are building "ArticleData", a data object. Slug, title, description, body, tagList, author reference, and timestamps per article. Owned by "platform#articles".

You are building "CommentData", a data object. Id, body, author reference, article reference, and timestamps per comment. Owned by "CommentsComponent".

You are building "CommentsComponent", an application component. Owns comments attached to articles. It reads and writes "CommentData". It is assigned to "Create comment", "Delete comment" and "List comments". It reads "ArticleData" (Validates that the parent article exists and resolves its slug.).

You are building "Create comment", an application service. Maps to POST /articles/{slug}/comments (CreateArticleComment). Owned by "CommentsComponent".

You are building "Delete comment", an application service. Maps to DELETE /articles/{slug}/comments/{id} (DeleteArticleComment). Restricted to the comment's Author; any other Member receives 403. Owned by "CommentsComponent".

You are building "List comments", an application service. Maps to GET /articles/{slug}/comments (GetArticleComments). Owned by "CommentsComponent".

You are building "ProfileComponent", an application component. Owns follow relationships between members and renders the public Profile view (username, bio, image, following) embedded wherever an author is shown. It serves "CommentsComponent" (Supplies the embedded author Profile on Comment responses.).
