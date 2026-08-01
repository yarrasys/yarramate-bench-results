// CommentsComponent — owns comments attached to articles (CommentData).
// Reads ArticleData (via ArticlesComponent) to validate the parent article
// exists and to resolve its slug.
const articlesComponent = require('../articles/articles-component');
const identityComponent = require('../identity/identity-component');
const profileComponent = require('../profile/profile-component');
const { blank, notFound, forbidden } = require('../shared/errors');

// CommentData: id, body, author reference, article reference, timestamps.
const commentsBySlug = new Map(); // articleSlug -> Comment[]
let nextId = 1;

function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function nowISO() {
  return new Date().toISOString();
}

function assertArticleExists(slug) {
  const article = articlesComponent.getArticleBySlug(slug);
  if (!article) throw notFound('article');
  return article;
}

function toCommentJSON(comment, viewerId) {
  const author = identityComponent.findById(comment.authorId);
  return {
    id: comment.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    body: comment.body,
    author: profileComponent.toProfileJSON(author, viewerId),
  };
}

function createComment(slug, authorId, { body }) {
  assertArticleExists(slug);
  if (isBlank(body)) throw blank(422, 'body');

  const comment = {
    id: nextId++,
    body,
    authorId,
    articleSlug: slug,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  if (!commentsBySlug.has(slug)) commentsBySlug.set(slug, []);
  commentsBySlug.get(slug).push(comment);
  return toCommentJSON(comment, authorId);
}

function listComments(slug, viewerId) {
  assertArticleExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  return comments.map((c) => toCommentJSON(c, viewerId));
}

function deleteComment(slug, commentId, callerId) {
  assertArticleExists(slug);
  const comments = commentsBySlug.get(slug) || [];
  const comment = comments.find((c) => c.id === commentId);
  if (!comment) throw notFound('comment');
  if (comment.authorId !== callerId) throw forbidden('comment');
  commentsBySlug.set(slug, comments.filter((c) => c.id !== commentId));
}

module.exports = { createComment, listComments, deleteComment };
