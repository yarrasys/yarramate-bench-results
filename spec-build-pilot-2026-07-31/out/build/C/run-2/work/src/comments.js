// CommentsComponent — owns CommentData attached to articles. Reads
// ArticleData (via ArticlesComponent) to validate the parent article exists.

const articles = require('./articles');
const profile = require('./profile');
const { fieldError } = require('./errors');

const commentsByArticle = new Map(); // slug -> array, chronological
let nextId = 1;

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === '';
}

function nowIso() {
  return new Date().toISOString();
}

function requireArticleExists(slug) {
  if (!articles.getArticleRaw(slug)) throw fieldError(404, 'article', 'not found');
}

function render(comment, viewerId) {
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profile.renderProfile(comment.authorId, viewerId),
  };
}

function createComment(slug, authorId, body) {
  requireArticleExists(slug);
  if (isBlank(body)) throw fieldError(422, 'body', "can't be blank");
  const createdAt = nowIso();
  const comment = { id: nextId++, slug, body, authorId, createdAt, updatedAt: createdAt };
  const list = commentsByArticle.get(slug) || [];
  list.push(comment);
  commentsByArticle.set(slug, list);
  return render(comment, authorId);
}

function listComments(slug, viewerId) {
  requireArticleExists(slug);
  const list = commentsByArticle.get(slug) || [];
  return list.map((comment) => render(comment, viewerId));
}

function deleteComment(slug, id, callerId) {
  requireArticleExists(slug);
  const list = commentsByArticle.get(slug) || [];
  const idx = list.findIndex((comment) => comment.id === id);
  if (idx === -1) throw fieldError(404, 'comment', 'not found');
  if (list[idx].authorId !== callerId) throw fieldError(403, 'comment', 'forbidden');
  list.splice(idx, 1);
}

exports.createComment = createComment;
exports.listComments = listComments;
exports.deleteComment = deleteComment;
