'use strict';

// Comment Service — owns comments on articles: list, create, delete. Owns
// the "Comment" data object exclusively (see DEVIATIONS.md). Reads
// "Article" only through the Article Service's existence check, and reads
// "User account" only through the Profile Service's author-profile
// accessor.

const { fail } = require('../shared/errors');
const articleService = require('../article-service');
const profileService = require('../profile-service');

const commentsBySlug = new Map();
let nextId = 1;

function isBlank(v) {
  return typeof v !== 'string' || v.trim().length === 0;
}

function toComment(comment, viewerId) {
  return {
    id: comment.id,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
    body: comment.body,
    author: profileService.toProfileById(comment.authorId, viewerId),
  };
}

function list(slug, viewerId) {
  articleService.ensureExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  return comments.map((c) => toComment(c, viewerId));
}

function create(slug, { body } = {}, authorId) {
  articleService.ensureExists(slug);
  if (isBlank(body)) fail(422, 'body', "can't be blank");

  const now = new Date();
  const comment = { id: nextId++, body, authorId, createdAt: now, updatedAt: now };
  if (!commentsBySlug.has(slug)) commentsBySlug.set(slug, []);
  commentsBySlug.get(slug).push(comment);
  return toComment(comment, authorId);
}

function remove(slug, commentId, userId) {
  articleService.ensureExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  const comment = comments.find((c) => c.id === commentId);
  if (!comment) fail(404, 'comment', 'not found');
  if (comment.authorId !== userId) fail(403, 'comment', 'forbidden');
  commentsBySlug.set(slug, comments.filter((c) => c.id !== commentId));
}

module.exports = { list, create, remove };
