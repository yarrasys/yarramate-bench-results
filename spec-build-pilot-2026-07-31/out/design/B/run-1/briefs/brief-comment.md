# Ad-hoc context

Connected neighbourhood of data#comment

## The pieces

You are building "Comments Service", an application component. List, create, and delete comments on an article. Owns the comment record, keyed by its own integer id. Depends on Articles Service to confirm the target article exists and on Profiles Service for the embedded commenter profile. It reads and writes "Comment".

You are building "Comment", a data object. Integer id, body, author reference, article reference, createdAt, updatedAt. Owned by Comments Service.
