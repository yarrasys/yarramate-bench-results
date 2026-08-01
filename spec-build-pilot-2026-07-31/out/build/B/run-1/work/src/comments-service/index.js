'use strict';

const { ApiError } = require('../api-gateway/errors');
const articlesService = require('../articles-service');
const profilesService = require('../profiles-service');
const auditLogService = require('../audit-log-service');

// Comments Service: list, create, and delete comments on an article. Owns
// the "Comment" record, keyed by its own integer id. Depends on Articles
// Service to confirm the target article exists and on Profiles Service for
// the embedded commenter profile.
const commentsById = new Map();
const commentIdsBySlug = new Map(); // slug -> ordered array of ids
let nextId = 1;

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function renderComment(comment, viewerId) {
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profilesService.renderProfileById(comment.authorId, viewerId),
  };
}

function listComments(slug, viewerId) {
  articlesService.requireArticle(slug);
  const ids = commentIdsBySlug.get(slug) || [];
  return { comments: ids.map((id) => renderComment(commentsById.get(id), viewerId)) };
}

function createComment(slug, body, actor) {
  articlesService.requireArticle(slug);
  if (isBlank(body)) {
    throw new ApiError(422, { body: ["can't be blank"] });
  }

  const now = new Date().toISOString();
  const comment = {
    id: nextId++,
    body,
    authorId: actor.id,
    articleSlug: slug,
    createdAt: now,
    updatedAt: now,
  };
  commentsById.set(comment.id, comment);
  const ids = commentIdsBySlug.get(slug) || [];
  ids.push(comment.id);
  commentIdsBySlug.set(slug, ids);

  auditLogService.recordAuditEntry(actor.id, 'create', 'comment', comment.id);
  return { comment: renderComment(comment, actor.id) };
}

function deleteComment(slug, id, actor) {
  articlesService.requireArticle(slug);
  const comment = commentsById.get(id);
  if (!comment || comment.articleSlug !== slug) {
    throw new ApiError(404, { comment: ['not found'] });
  }
  if (comment.authorId !== actor.id) {
    throw new ApiError(403, { comment: ['forbidden'] });
  }

  commentsById.delete(id);
  const ids = commentIdsBySlug.get(slug) || [];
  commentIdsBySlug.set(slug, ids.filter((cid) => cid !== id));

  auditLogService.recordAuditEntry(actor.id, 'delete', 'comment', id);
}

function deleteAllForArticle(slug) {
  const ids = commentIdsBySlug.get(slug) || [];
  for (const id of ids) commentsById.delete(id);
  commentIdsBySlug.delete(slug);
}

module.exports = { listComments, createComment, deleteComment, deleteAllForArticle };
