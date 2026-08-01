const commentRepo = require('../persistence/commentRepo');
const authService = require('./authService');
const profileService = require('./profileService');
const articleService = require('./articleService');
const { isBlank } = require('../util/validate');
const { ValidationError, NotFoundError, ForbiddenError } = require('../errors/domainErrors');

// Comment Service: comment CRUD scoped to an article. Reads article
// existence through Article Service's public interface, never the article
// repository directly.

function toCommentView(row, viewerId) {
  const author = authService.findById(row.authorId);
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    body: row.body,
    author: profileService.toProfile(author, viewerId),
  };
}

function createComment(slug, authorId, { body }) {
  const article = articleService.getRawBySlug(slug);
  if (isBlank(body)) throw new ValidationError({ body: ["can't be blank"] });
  const row = commentRepo.create({ articleId: article.id, authorId, body });
  return toCommentView(row, authorId);
}

function listComments(slug, viewerId) {
  const article = articleService.getRawBySlug(slug);
  return commentRepo.listByArticle(article.id).map((row) => toCommentView(row, viewerId));
}

function deleteComment(slug, commentId, callerId) {
  const article = articleService.getRawBySlug(slug);
  const comment = commentRepo.findById(commentId);
  if (!comment || comment.articleId !== article.id) throw new NotFoundError('comment');
  if (comment.authorId !== callerId) throw new ForbiddenError('comment');
  commentRepo.remove(commentId);
}

function removeAllForArticle(articleId) {
  commentRepo.removeAllForArticle(articleId);
}

module.exports = { createComment, listComments, deleteComment, removeAllForArticle };
