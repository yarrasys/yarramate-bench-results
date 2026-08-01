'use strict';

// HTTP Gateway route handlers: parse/validate request bodies against the
// spec's shapes, call into the appropriate service(s), and (for mutating
// routes in D2's table) record the audit entry at the call site.

const authService = require('../services/authService');
const userService = require('../services/userService');
const profileService = require('../services/profileService');
const articleService = require('../services/articleService');
const commentService = require('../services/commentService');
const favoriteService = require('../services/favoriteService');
const tagService = require('../services/tagService');
const auditService = require('../services/auditService');
const revisionStore = require('../services/revisionStore');
const auditRecorder = require('../middleware/auditRecorder');

function pagination(query, defaults = { limit: 20, offset: 0 }) {
  const limit = Number.isFinite(Number(query.limit)) && query.limit !== undefined ? parseInt(query.limit, 10) : defaults.limit;
  const offset = Number.isFinite(Number(query.offset)) && query.offset !== undefined ? parseInt(query.offset, 10) : defaults.offset;
  return {
    limit: Number.isNaN(limit) || limit < 0 ? defaults.limit : limit,
    offset: Number.isNaN(offset) || offset < 0 ? defaults.offset : offset,
  };
}

const handlers = {
  register(ctx) {
    const user = authService.register(ctx.body.user || {});
    return { status: 201, body: { user } };
  },

  login(ctx) {
    const user = authService.login(ctx.body.user || {});
    return { status: 200, body: { user } };
  },

  getCurrentUser(ctx) {
    const user = userService.getCurrentUser(ctx.user.id);
    return { status: 200, body: { user } };
  },

  updateCurrentUser(ctx) {
    const user = userService.updateCurrentUser(ctx.user.id, ctx.body.user || {});
    auditRecorder.record(ctx.user, 'update', 'user', user.username);
    return { status: 200, body: { user } };
  },

  getProfile(ctx) {
    const profile = profileService.getProfile(ctx.params.username, ctx.user && ctx.user.id);
    return { status: 200, body: { profile } };
  },

  followUser(ctx) {
    const profile = profileService.follow(ctx.user.id, ctx.params.username);
    auditRecorder.record(ctx.user, 'follow', 'profile', ctx.params.username);
    return { status: 200, body: { profile } };
  },

  unfollowUser(ctx) {
    const profile = profileService.unfollow(ctx.user.id, ctx.params.username);
    auditRecorder.record(ctx.user, 'unfollow', 'profile', ctx.params.username);
    return { status: 200, body: { profile } };
  },

  getFeed(ctx) {
    const result = articleService.getFeed(ctx.user.id, pagination(ctx.query));
    return { status: 200, body: result };
  },

  listArticles(ctx) {
    const { tag, author, favorited } = ctx.query;
    const result = articleService.listArticles(
      { tag, author, favorited, ...pagination(ctx.query) },
      ctx.user && ctx.user.id
    );
    return { status: 200, body: result };
  },

  createArticle(ctx) {
    const article = articleService.createArticle(ctx.user.id, ctx.body.article || {});
    auditRecorder.record(ctx.user, 'create', 'article', article.slug);
    return { status: 201, body: { article } };
  },

  getArticle(ctx) {
    const article = articleService.getArticle(ctx.params.slug, ctx.user && ctx.user.id);
    return { status: 200, body: { article } };
  },

  updateArticle(ctx) {
    const article = articleService.updateArticle(ctx.params.slug, ctx.user.id, ctx.body.article || {});
    auditRecorder.record(ctx.user, 'update', 'article', article.slug);
    return { status: 200, body: { article } };
  },

  deleteArticle(ctx) {
    articleService.deleteArticle(ctx.params.slug, ctx.user.id);
    auditRecorder.record(ctx.user, 'delete', 'article', ctx.params.slug);
    return { status: 204, body: null };
  },

  listComments(ctx) {
    const comments = commentService.listComments(ctx.params.slug, ctx.user && ctx.user.id);
    return { status: 200, body: { comments } };
  },

  createComment(ctx) {
    const comment = commentService.createComment(ctx.params.slug, ctx.user.id, (ctx.body.comment || {}).body);
    auditRecorder.record(ctx.user, 'create', 'comment', comment.id);
    return { status: 201, body: { comment } };
  },

  deleteComment(ctx) {
    const commentId = Number(ctx.params.id);
    commentService.deleteComment(ctx.params.slug, commentId, ctx.user.id);
    auditRecorder.record(ctx.user, 'delete', 'comment', commentId);
    return { status: 204, body: null };
  },

  favoriteArticle(ctx) {
    const row = articleService.getBySlugOrThrow(ctx.params.slug);
    favoriteService.favorite(ctx.user.id, row.id);
    const article = articleService.getArticle(ctx.params.slug, ctx.user.id);
    auditRecorder.record(ctx.user, 'favorite', 'article', ctx.params.slug);
    return { status: 200, body: { article } };
  },

  unfavoriteArticle(ctx) {
    const row = articleService.getBySlugOrThrow(ctx.params.slug);
    favoriteService.unfavorite(ctx.user.id, row.id);
    const article = articleService.getArticle(ctx.params.slug, ctx.user.id);
    auditRecorder.record(ctx.user, 'unfavorite', 'article', ctx.params.slug);
    return { status: 200, body: { article } };
  },

  getRevisions(ctx) {
    const row = articleService.getBySlugOrThrow(ctx.params.slug);
    const result = revisionStore.getRevisions(row, ctx.user.id);
    return { status: 200, body: result };
  },

  getTags(_ctx) {
    return { status: 200, body: { tags: tagService.listAllTags() } };
  },

  getAudit(ctx) {
    const result = auditService.listForCaller(ctx.user.id, pagination(ctx.query));
    return { status: 200, body: result };
  },
};

module.exports = handlers;
