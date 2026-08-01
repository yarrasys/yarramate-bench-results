'use strict';

// Comment Service: comment CRUD scoped to a parent article. Depends on
// Article Service only to resolve a slug to an article id and to confirm
// the article exists (404 if not) - it never writes to articles.

const commentRepository = require('../repositories/commentRepository');
const userRepository = require('../repositories/userRepository');
const articleService = require('./articleService');
const profileService = require('./profileService');
const { isBlank } = require('../util/validation');
const { validationError, notFoundError, forbiddenError } = require('../gateway/errors');

function toDTO(row, viewerId) {
  const author = userRepository.findById(row.authorId);
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    body: row.body,
    author: profileService.buildProfileForUser(author, viewerId),
  };
}

function createComment(slug, authorId, body) {
  const article = articleService.getBySlugOrThrow(slug);
  if (isBlank(body)) throw validationError({ body: ["can't be blank"] });
  const row = commentRepository.create({ articleId: article.id, authorId, body });
  return toDTO(row, authorId);
}

function listComments(slug, viewerId) {
  const article = articleService.getBySlugOrThrow(slug);
  return commentRepository.listByArticle(article.id).map((row) => toDTO(row, viewerId));
}

function deleteComment(slug, commentId, actorId) {
  const article = articleService.getBySlugOrThrow(slug);
  const row = commentRepository.findById(commentId);
  if (!row || row.articleId !== article.id) {
    throw notFoundError({ comment: ['not found'] });
  }
  if (row.authorId !== actorId) {
    throw forbiddenError({ comment: ['forbidden'] });
  }
  commentRepository.remove(row.id);
}

module.exports = { createComment, listComments, deleteComment };
