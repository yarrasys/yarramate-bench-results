// Comments Service: list, create, and delete comments on an article. Owns
// the Comment record, keyed by its own integer id. Depends on Articles
// Service to confirm the target article exists and on Profiles Service for
// the embedded commenter profile.
const { isBlank } = require('../util/validate');
const { ValidationError, NotFoundError, ForbiddenError } = require('../gateway/errors');
const articlesService = require('../articlesService');
const identityService = require('../identityService');
const profilesService = require('../profilesService');
const auditLogService = require('../auditLogService');

// Owned store: Comment (id, body, authorId, slug, createdAt, updatedAt)
const commentsById = new Map();
let nextId = 1;

function render(comment, viewerId) {
  const author = identityService.getById(comment.authorId);
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profilesService.toProfile(author, viewerId),
  };
}

function requireArticle(slug) {
  if (!articlesService.exists(slug)) throw new NotFoundError('article');
}

function createComment(userId, slug, { body }) {
  requireArticle(slug);
  if (isBlank(body)) throw new ValidationError({ body: ["can't be blank"] });

  const now = new Date().toISOString();
  const comment = { id: nextId++, body, authorId: userId, slug, createdAt: now, updatedAt: now };
  commentsById.set(comment.id, comment);
  auditLogService.record(userId, 'create', 'comment', comment.id);
  return render(comment, userId);
}

function listComments(viewerId, slug) {
  requireArticle(slug);
  const list = [...commentsById.values()]
    .filter((c) => c.slug === slug)
    .sort((a, b) => a.id - b.id);
  return list.map((c) => render(c, viewerId));
}

function deleteComment(userId, slug, id) {
  requireArticle(slug);
  const comment = commentsById.get(id);
  if (!comment || comment.slug !== slug) throw new NotFoundError('comment');
  if (comment.authorId !== userId) throw new ForbiddenError('comment');
  commentsById.delete(id);
  auditLogService.record(userId, 'delete', 'comment', id);
}

function deleteForArticle(slug) {
  for (const [id, comment] of commentsById) {
    if (comment.slug === slug) commentsById.delete(id);
  }
}

module.exports = { createComment, listComments, deleteComment, deleteForArticle };
