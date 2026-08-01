'use strict';

// Route table used by the HTTP Router (src/httpRouter.js). Each entry
// declares: method/path, whether auth is required/optional/none, the
// handler (calls into exactly one service per the design's boundaries),
// and - for the ten mutating routes D2 names - static audit metadata so
// Audit Middleware never has to know domain logic (see
// src/middleware/auditMiddleware.js).

const authService = require('./services/authService');
const userService = require('./services/userService');
const profileService = require('./services/profileService');
const articleService = require('./services/articleService');
const commentService = require('./services/commentService');
const tagService = require('./services/tagService');
const revisionService = require('./services/revisionService');
const auditLogService = require('./services/auditLogService');
const feedListingQueryLayer = require('./services/feedListingQueryLayer');
const { Errors } = require('./errors');

function pageParams(query) {
  const limit = Number.parseInt(query.limit, 10);
  const offset = Number.parseInt(query.offset, 10);
  return {
    limit: Number.isFinite(limit) && limit > 0 ? limit : 20,
    offset: Number.isFinite(offset) && offset >= 0 ? offset : 0,
  };
}

const routes = [
  {
    method: 'POST',
    path: '/api/users',
    authMode: 'none',
    handler: ({ payload }) => {
      const user = authService.register(payload.user || {});
      return { status: 201, body: { user } };
    },
  },
  {
    method: 'POST',
    path: '/api/users/login',
    authMode: 'none',
    handler: ({ payload }) => {
      const user = authService.login(payload.user || {});
      return { status: 200, body: { user } };
    },
  },
  {
    method: 'GET',
    path: '/api/user',
    authMode: 'required',
    handler: ({ userId }) => {
      const user = userService.findById(userId);
      return { status: 200, body: { user: userService.toUserDto(user) } };
    },
  },
  {
    method: 'PUT',
    path: '/api/user',
    authMode: 'required',
    handler: ({ userId, payload }) => {
      const updated = userService.updateUser(userId, payload.user || {});
      return { status: 200, body: { user: userService.toUserDto(updated) } };
    },
    audit: {
      action: 'update',
      resourceType: 'user',
      resourceIdOf: (params, body) => body.user.username,
    },
  },
  {
    method: 'GET',
    path: '/api/profiles/:username',
    authMode: 'optional',
    handler: ({ params, userId }) => ({ status: 200, body: { profile: profileService.getProfile(params.username, userId) } }),
  },
  {
    method: 'POST',
    path: '/api/profiles/:username/follow',
    authMode: 'required',
    handler: ({ params, userId }) => ({ status: 200, body: { profile: profileService.follow(userId, params.username) } }),
    audit: {
      action: 'follow',
      resourceType: 'profile',
      resourceIdOf: (params) => params.username,
    },
  },
  {
    method: 'DELETE',
    path: '/api/profiles/:username/follow',
    authMode: 'required',
    handler: ({ params, userId }) => ({ status: 200, body: { profile: profileService.unfollow(userId, params.username) } }),
    audit: {
      action: 'unfollow',
      resourceType: 'profile',
      resourceIdOf: (params) => params.username,
    },
  },
  {
    method: 'GET',
    path: '/api/articles/feed',
    authMode: 'required',
    handler: ({ query, userId }) => ({ status: 200, body: feedListingQueryLayer.feed({ viewerId: userId, ...pageParams(query) }) }),
  },
  {
    method: 'GET',
    path: '/api/articles',
    authMode: 'optional',
    handler: ({ query, userId }) => ({
      status: 200,
      body: feedListingQueryLayer.list({
        tag: query.tag,
        author: query.author,
        favorited: query.favorited,
        viewerId: userId,
        ...pageParams(query),
      }),
    }),
  },
  {
    method: 'POST',
    path: '/api/articles',
    authMode: 'required',
    handler: ({ userId, payload }) => ({ status: 201, body: { article: articleService.create(userId, payload.article || {}) } }),
    audit: {
      action: 'create',
      resourceType: 'article',
      resourceIdOf: (params, body) => body.article.slug,
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug',
    authMode: 'optional',
    handler: ({ params, userId }) => ({ status: 200, body: { article: articleService.getBySlug(params.slug, userId) } }),
  },
  {
    method: 'PUT',
    path: '/api/articles/:slug',
    authMode: 'required',
    handler: ({ params, userId, payload }) => ({ status: 200, body: { article: articleService.update(params.slug, userId, payload.article || {}) } }),
    audit: {
      action: 'update',
      resourceType: 'article',
      resourceIdOf: (params, body) => body.article.slug,
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug',
    authMode: 'required',
    handler: ({ params, userId }) => {
      articleService.remove(params.slug, userId);
      return { status: 204 };
    },
    audit: {
      action: 'delete',
      resourceType: 'article',
      resourceIdOf: (params) => params.slug,
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/revisions',
    authMode: 'required',
    handler: ({ params, userId }) => {
      const article = articleService.getBySlugOrThrow(params.slug);
      return { status: 200, body: revisionService.listForArticle(article, userId) };
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/comments',
    authMode: 'optional',
    handler: ({ params, userId }) => {
      const article = articleService.getBySlugOrThrow(params.slug);
      return { status: 200, body: { comments: commentService.listForArticle(article.id, userId) } };
    },
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/comments',
    authMode: 'required',
    handler: ({ params, userId, payload }) => {
      const article = articleService.getBySlugOrThrow(params.slug);
      const comment = commentService.create(article.id, userId, (payload.comment || {}).body);
      return { status: 201, body: { comment: commentService.toCommentDto(comment, userId) } };
    },
    audit: {
      action: 'create',
      resourceType: 'comment',
      resourceIdOf: (params, body) => body.comment.id,
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/comments/:id',
    authMode: 'required',
    handler: ({ params, userId }) => {
      const article = articleService.getBySlugOrThrow(params.slug);
      const commentId = Number.parseInt(params.id, 10);
      if (!Number.isFinite(commentId)) throw Errors.notFound('comment');
      commentService.remove(article.id, commentId, userId);
      return { status: 204 };
    },
    audit: {
      action: 'delete',
      resourceType: 'comment',
      resourceIdOf: (params) => params.id,
    },
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/favorite',
    authMode: 'required',
    handler: ({ params, userId }) => ({ status: 200, body: { article: articleService.favoriteArticle(params.slug, userId) } }),
    audit: {
      action: 'favorite',
      resourceType: 'article',
      resourceIdOf: (params) => params.slug,
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/favorite',
    authMode: 'required',
    handler: ({ params, userId }) => ({ status: 200, body: { article: articleService.unfavoriteArticle(params.slug, userId) } }),
    audit: {
      action: 'unfavorite',
      resourceType: 'article',
      resourceIdOf: (params) => params.slug,
    },
  },
  {
    method: 'GET',
    path: '/api/tags',
    authMode: 'none',
    handler: () => ({ status: 200, body: { tags: tagService.listTags() } }),
  },
  {
    method: 'GET',
    path: '/api/audit',
    authMode: 'required',
    handler: ({ query, userId }) => ({ status: 200, body: auditLogService.listForUser(userId, pageParams(query)) }),
  },
];

module.exports = { routes };
