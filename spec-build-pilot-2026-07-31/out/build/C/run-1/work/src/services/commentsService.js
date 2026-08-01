'use strict';

// Comments Service — list, create, and delete comments on an article.
// Owns the Comment record, keyed by its own integer id. Depends on
// Articles Service to confirm the target article exists and on
// Profiles Service for the embedded commenter profile.

const articlesService = require('./articlesService');
const profilesService = require('./profilesService');
const auditLogService = require('./auditLogService');
const { makeIdCounter } = require('../lib/ids');
const { notFound, forbidden, unprocessable } = require('../lib/apiError');

const nextId = makeIdCounter(1);

// Comment store: id -> { id, body, authorId, articleSlug, createdAt, updatedAt }
const commentsById = new Map();

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function toCommentResponse(comment, viewerId) {
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profilesService.buildProfile(comment.authorId, viewerId),
  };
}

function list(slug, viewerId) {
  articlesService.assertExists(slug);
  const comments = Array.from(commentsById.values())
    .filter((c) => c.articleSlug === slug)
    .sort((a, b) => a.id - b.id);
  return comments.map((c) => toCommentResponse(c, viewerId));
}

function create(userId, slug, body) {
  articlesService.assertExists(slug);
  if (isBlank(body)) throw unprocessable({ body: ["can't be blank"] });

  const now = new Date().toISOString();
  const comment = {
    id: nextId(),
    body,
    authorId: userId,
    articleSlug: slug,
    createdAt: now,
    updatedAt: now,
  };
  commentsById.set(comment.id, comment);
  auditLogService.record(userId, 'create', 'comment', String(comment.id));
  return comment;
}

function remove(userId, slug, commentId) {
  articlesService.assertExists(slug);
  const comment = commentsById.get(commentId);
  if (!comment || comment.articleSlug !== slug) throw notFound('comment');
  if (comment.authorId !== userId) throw forbidden('comment');

  commentsById.delete(commentId);
  auditLogService.record(userId, 'delete', 'comment', String(commentId));
}

function deleteAllForArticle(slug) {
  for (const comment of commentsById.values()) {
    if (comment.articleSlug === slug) commentsById.delete(comment.id);
  }
}

Object.assign(module.exports, { list, create, remove, deleteAllForArticle, toCommentResponse });
