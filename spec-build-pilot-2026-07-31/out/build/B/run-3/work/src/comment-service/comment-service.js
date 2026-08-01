// Comment Service — owns comments on articles: list, create, delete. Reads
// "Article" (existence) and "User account" (author identity/profile).
const authService = require('../auth-service/auth-service');
const profileService = require('../profile-service/profile-service');
const { ValidationError, NotFoundError, ForbiddenError } = require('../lib/errors');

let nextId = 1;
// slug -> comments[]
const commentsBySlug = new Map();

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

function toResponse(comment, viewerId) {
  const author = authService.getById(comment.authorId);
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profileService.toProfile(author, viewerId),
  };
}

function assertArticleExists(slug) {
  const articleService = require('../article-service/article-service');
  const article = articleService.getRawBySlug(slug);
  if (!article) throw new NotFoundError('article');
  return article;
}

function create(slug, authorId, body, viewerId) {
  assertArticleExists(slug);
  if (isBlank(body)) throw new ValidationError({ body: ["can't be blank"] });

  const now = new Date().toISOString();
  const comment = {
    id: nextId++,
    body,
    authorId,
    createdAt: now,
    updatedAt: now,
  };
  const list = commentsBySlug.get(slug) || [];
  list.push(comment);
  commentsBySlug.set(slug, list);
  return toResponse(comment, viewerId);
}

function list(slug, viewerId) {
  assertArticleExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  return comments.map((c) => toResponse(c, viewerId));
}

function remove(slug, commentId, requestingUserId) {
  assertArticleExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  const comment = comments.find((c) => c.id === commentId);
  if (!comment) throw new NotFoundError('comment');
  if (comment.authorId !== requestingUserId) throw new ForbiddenError('comment');
  commentsBySlug.set(
    slug,
    comments.filter((c) => c.id !== commentId)
  );
}

function deleteAllForArticle(slug) {
  commentsBySlug.delete(slug);
}

module.exports = { create, list, remove, deleteAllForArticle };
