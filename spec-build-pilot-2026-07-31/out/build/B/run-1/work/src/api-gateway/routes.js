'use strict';

const identityService = require('../identity-service');
const articlesService = require('../articles-service');
const commentsService = require('../comments-service');
const favoritesService = require('../favorites-service');
const profilesService = require('../profiles-service');
const tagsService = require('../tags-service');
const auditLogService = require('../audit-log-service');
const { handleUpdateArticleRequest } = require('./handle-update-article-request');

function toInt(value, fallback) {
  if (value === undefined) return fallback;
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

// Single HTTP entrypoint's route table: every path, method, and auth mode
// in the pinned OpenAPI surface, plus the D2/D3 delta endpoints. `auth` is
// 'required' | 'optional' | 'none' (register/login never see a token at
// all, even if one is sent). Every route here runs through the same
// Auth-Middleware-then-Rate-Limiter dispatch in index.js; `handler` is only
// ever the owning domain service.
const routes = [
  {
    method: 'POST',
    segments: ['users'],
    auth: 'none',
    status: 201,
    handler: (req, params, query, body) => ({ user: identityService.register((body && body.user) || {}) }),
  },
  {
    method: 'POST',
    segments: ['users', 'login'],
    auth: 'none',
    handler: (req, params, query, body) => ({ user: identityService.login((body && body.user) || {}) }),
  },
  {
    method: 'GET',
    segments: ['user'],
    auth: 'required',
    handler: (req, params, query, body, user) => ({ user: identityService.getCurrentUser(user) }),
  },
  {
    method: 'PUT',
    segments: ['user'],
    auth: 'required',
    handler: (req, params, query, body, user) => ({
      user: identityService.updateCurrentUser(user, (body && body.user) || {}),
    }),
  },
  {
    method: 'GET',
    segments: ['profiles', ':username'],
    auth: 'optional',
    handler: (req, params, query, body, user) => profilesService.getProfile(params.username, user && user.id),
  },
  {
    method: 'POST',
    segments: ['profiles', ':username', 'follow'],
    auth: 'required',
    handler: (req, params, query, body, user) => profilesService.follow(params.username, user),
  },
  {
    method: 'DELETE',
    segments: ['profiles', ':username', 'follow'],
    auth: 'required',
    handler: (req, params, query, body, user) => profilesService.unfollow(params.username, user),
  },
  {
    method: 'GET',
    segments: ['articles', 'feed'],
    auth: 'required',
    handler: (req, params, query, body, user) =>
      articlesService.getFeed({ limit: toInt(query.limit, 20), offset: toInt(query.offset, 0) }, user),
  },
  {
    method: 'GET',
    segments: ['articles'],
    auth: 'optional',
    handler: (req, params, query, body, user) =>
      articlesService.listArticles(
        {
          tag: query.tag,
          author: query.author,
          favorited: query.favorited,
          limit: toInt(query.limit, 20),
          offset: toInt(query.offset, 0),
        },
        user && user.id,
      ),
  },
  {
    method: 'POST',
    segments: ['articles'],
    auth: 'required',
    status: 201,
    handler: (req, params, query, body, user) => articlesService.createArticle((body && body.article) || {}, user),
  },
  {
    method: 'GET',
    segments: ['articles', ':slug'],
    auth: 'optional',
    handler: (req, params, query, body, user) => articlesService.getArticle(params.slug, user && user.id),
  },
  {
    method: 'PUT',
    segments: ['articles', ':slug'],
    auth: 'required',
    // Named per the design: this is "Handle Update Article Request", the
    // one route wired explicitly rather than through the generic dispatch.
    custom: handleUpdateArticleRequest,
  },
  {
    method: 'DELETE',
    segments: ['articles', ':slug'],
    auth: 'required',
    handler: (req, params, query, body, user) => {
      articlesService.deleteArticle(params.slug, user);
      return null;
    },
  },
  {
    method: 'GET',
    segments: ['articles', ':slug', 'revisions'],
    auth: 'required',
    handler: (req, params, query, body, user) => articlesService.getRevisionsForAuthor(params.slug, user),
  },
  {
    method: 'GET',
    segments: ['articles', ':slug', 'comments'],
    auth: 'optional',
    handler: (req, params, query, body, user) => commentsService.listComments(params.slug, user && user.id),
  },
  {
    method: 'POST',
    segments: ['articles', ':slug', 'comments'],
    auth: 'required',
    status: 201,
    handler: (req, params, query, body, user) =>
      commentsService.createComment(params.slug, (body && body.comment && body.comment.body), user),
  },
  {
    method: 'DELETE',
    segments: ['articles', ':slug', 'comments', ':id'],
    auth: 'required',
    handler: (req, params, query, body, user) => {
      commentsService.deleteComment(params.slug, toInt(params.id, -1), user);
      return null;
    },
  },
  {
    method: 'POST',
    segments: ['articles', ':slug', 'favorite'],
    auth: 'required',
    handler: (req, params, query, body, user) => favoritesService.favorite(params.slug, user),
  },
  {
    method: 'DELETE',
    segments: ['articles', ':slug', 'favorite'],
    auth: 'required',
    handler: (req, params, query, body, user) => favoritesService.unfavorite(params.slug, user),
  },
  {
    method: 'GET',
    segments: ['tags'],
    auth: 'none',
    handler: () => tagsService.getTags(),
  },
  {
    method: 'GET',
    segments: ['audit'],
    auth: 'required',
    handler: (req, params, query, body, user) =>
      auditLogService.getAuditLog(user.id, { limit: toInt(query.limit, 20), offset: toInt(query.offset, 0) }),
  },
];

module.exports = { routes };
