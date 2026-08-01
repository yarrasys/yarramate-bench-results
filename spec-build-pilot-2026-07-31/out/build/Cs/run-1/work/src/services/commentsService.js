// Comments Service. List, create, and delete comments on an article. Owns
// the Comment record, keyed by its own integer id. Depends on Articles
// Service to confirm the target article exists and on Profiles Service for
// the embedded commenter profile.
const { fieldError } = require('../errors');
const { requireNonBlankString } = require('../validate');
const articlesService = require('./articlesService');
const profilesService = require('./profilesService');
const auditLogService = require('./auditLogService');

let nextId = 1;
// slug -> Comment[], insertion order (oldest first).
const commentsBySlug = new Map();

function toCommentDTO(comment, viewerUsername) {
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profilesService.getProfile(comment.authorUsername, viewerUsername),
  };
}

function listComments(slug, viewerUsername) {
  articlesService.assertExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  return comments.map((c) => toCommentDTO(c, viewerUsername));
}

function createComment(slug, authorUser, { body }) {
  articlesService.assertExists(slug);
  requireNonBlankString(body, 'body');

  const now = new Date().toISOString();
  const comment = {
    id: nextId++,
    slug,
    body,
    authorUsername: authorUser.username,
    createdAt: now,
    updatedAt: now,
  };
  if (!commentsBySlug.has(slug)) commentsBySlug.set(slug, []);
  commentsBySlug.get(slug).push(comment);

  auditLogService.record(authorUser.username, 'create', 'comment', comment.id);

  return toCommentDTO(comment, authorUser.username);
}

function deleteComment(slug, commentId, requesterUser) {
  articlesService.assertExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  const index = comments.findIndex((c) => c.id === commentId);
  if (index === -1) throw fieldError(404, 'comment', 'not found');
  const comment = comments[index];
  if (comment.authorUsername !== requesterUser.username) {
    throw fieldError(403, 'comment', 'forbidden');
  }
  comments.splice(index, 1);

  auditLogService.record(requesterUser.username, 'delete', 'comment', comment.id);
}

module.exports = { listComments, createComment, deleteComment };
