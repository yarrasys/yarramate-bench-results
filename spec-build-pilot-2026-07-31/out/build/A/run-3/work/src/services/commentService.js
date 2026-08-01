'use strict';

// Comment Service (see handoff/DESIGN.md).
// Owns `comments` and comment authorship checks. Scoped to an article, but
// article existence itself is Article Service's concern - callers look the
// article up first and pass its internal id in.

const persistence = require('../persistence');
const userService = require('./userService');
const profileService = require('./profileService');
const { Errors } = require('../errors');

function toCommentDto(comment, viewerId) {
  const author = userService.findById(comment.authorId);
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profileService.toProfileDto(author, viewerId),
  };
}

function create(articleId, authorId, body) {
  if (typeof body !== 'string' || body.length === 0) {
    throw Errors.validation('body', "can't be blank");
  }
  const comment = persistence.comments.create({ articleId, authorId, body });
  return comment;
}

function listForArticle(articleId, viewerId) {
  return persistence.comments.listForArticle(articleId).map((c) => toCommentDto(c, viewerId));
}

function remove(articleId, commentId, userId) {
  const comment = persistence.comments.getById(commentId);
  if (!comment || comment.articleId !== articleId) {
    throw Errors.notFound('comment');
  }
  if (comment.authorId !== userId) {
    throw Errors.forbidden('comment');
  }
  persistence.comments.delete(commentId);
}

function deleteAllForArticle(articleId) {
  persistence.comments.deleteAllForArticle(articleId);
}

module.exports = { create, listForArticle, remove, deleteAllForArticle, toCommentDto };
