'use strict';

// The route table the API Gateway dispatches against. `auth` is one of
// 'none' | 'optional' | 'required'. Handlers receive a plain request
// context and return { status, body } or throw an ApiError (rendered by
// the gateway into the GenericErrorModel envelope).
//
// Order matters: literal path segments (e.g. "feed") must be listed
// before a same-depth param route (e.g. ":slug") so they aren't
// swallowed by the param capture.

const identityService = require('../services/identityService');
const profilesService = require('../services/profilesService');
const articlesService = require('../services/articlesService');
const commentsService = require('../services/commentsService');
const favoritesService = require('../services/favoritesService');
const tagsService = require('../services/tagsService');
const auditLogService = require('../services/auditLogService');
const articleRevisionService = require('../services/articleRevisionService');

function toIntOr(value, fallback) {
  if (value === undefined) return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

module.exports = [
  {
    method: 'POST',
    path: '/api/users',
    auth: 'none',
    handler: (ctx) => {
      const user = identityService.register(ctx.body.user || {});
      return { status: 201, body: { user: identityService.toUserResponse(user) } };
    },
  },
  {
    method: 'POST',
    path: '/api/users/login',
    auth: 'none',
    handler: (ctx) => {
      const user = identityService.login(ctx.body.user || {});
      return { status: 200, body: { user: identityService.toUserResponse(user) } };
    },
  },
  {
    method: 'GET',
    path: '/api/user',
    auth: 'required',
    handler: (ctx) => ({ status: 200, body: { user: identityService.toUserResponse(ctx.user) } }),
  },
  {
    method: 'PUT',
    path: '/api/user',
    auth: 'required',
    handler: (ctx) => {
      const updated = identityService.updateUser(ctx.user.id, ctx.body.user || {});
      return { status: 200, body: { user: identityService.toUserResponse(updated) } };
    },
  },

  // Articles: "feed" (literal) must precede ":slug" routes.
  {
    method: 'GET',
    path: '/api/articles/feed',
    auth: 'required',
    handler: (ctx) => {
      const { limit, offset } = ctx.query;
      const result = articlesService.feed(ctx.user.id, { limit: toIntOr(limit, 20), offset: toIntOr(offset, 0) });
      return { status: 200, body: result };
    },
  },
  {
    method: 'GET',
    path: '/api/articles',
    auth: 'optional',
    handler: (ctx) => {
      const { tag, author, favorited, limit, offset } = ctx.query;
      const result = articlesService.list(
        { tag, author, favorited, limit: toIntOr(limit, 20), offset: toIntOr(offset, 0) },
        ctx.user ? ctx.user.id : null
      );
      return { status: 200, body: result };
    },
  },
  {
    method: 'POST',
    path: '/api/articles',
    auth: 'required',
    handler: (ctx) => {
      const article = articlesService.create(ctx.user.id, ctx.body.article || {});
      return { status: 201, body: { article: articlesService.toArticleResponse(article, ctx.user.id) } };
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/comments',
    auth: 'optional',
    handler: (ctx) => {
      const comments = commentsService.list(ctx.params.slug, ctx.user ? ctx.user.id : null);
      return { status: 200, body: { comments } };
    },
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/comments',
    auth: 'required',
    handler: (ctx) => {
      const comment = commentsService.create(ctx.user.id, ctx.params.slug, (ctx.body.comment || {}).body);
      return { status: 201, body: { comment: commentsService.toCommentResponse(comment, ctx.user.id) } };
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/comments/:id',
    auth: 'required',
    handler: (ctx) => {
      commentsService.remove(ctx.user.id, ctx.params.slug, toIntOr(ctx.params.id, -1));
      return { status: 204, body: null };
    },
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/favorite',
    auth: 'required',
    handler: (ctx) => {
      favoritesService.favorite(ctx.user.id, ctx.params.slug);
      const article = articlesService.getBySlugOrThrow(ctx.params.slug);
      return { status: 200, body: { article: articlesService.toArticleResponse(article, ctx.user.id) } };
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/favorite',
    auth: 'required',
    handler: (ctx) => {
      favoritesService.unfavorite(ctx.user.id, ctx.params.slug);
      const article = articlesService.getBySlugOrThrow(ctx.params.slug);
      return { status: 200, body: { article: articlesService.toArticleResponse(article, ctx.user.id) } };
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/revisions',
    auth: 'required',
    handler: (ctx) => {
      const result = articleRevisionService.listForViewer(ctx.params.slug, ctx.user.id);
      return { status: 200, body: result };
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug',
    auth: 'optional',
    handler: (ctx) => {
      const article = articlesService.get(ctx.params.slug, ctx.user ? ctx.user.id : null);
      return { status: 200, body: { article } };
    },
  },
  {
    method: 'PUT',
    path: '/api/articles/:slug',
    auth: 'required',
    handler: (ctx) => {
      const article = articlesService.update(ctx.params.slug, ctx.user.id, ctx.body.article || {});
      return { status: 200, body: { article: articlesService.toArticleResponse(article, ctx.user.id) } };
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug',
    auth: 'required',
    handler: (ctx) => {
      articlesService.remove(ctx.params.slug, ctx.user.id);
      return { status: 204, body: null };
    },
  },

  // Profiles
  {
    method: 'GET',
    path: '/api/profiles/:username',
    auth: 'optional',
    handler: (ctx) => {
      const profile = profilesService.getProfile(ctx.params.username, ctx.user ? ctx.user.id : null);
      return { status: 200, body: { profile } };
    },
  },
  {
    method: 'POST',
    path: '/api/profiles/:username/follow',
    auth: 'required',
    handler: (ctx) => {
      const profile = profilesService.follow(ctx.user.id, ctx.params.username);
      return { status: 200, body: { profile } };
    },
  },
  {
    method: 'DELETE',
    path: '/api/profiles/:username/follow',
    auth: 'required',
    handler: (ctx) => {
      const profile = profilesService.unfollow(ctx.user.id, ctx.params.username);
      return { status: 200, body: { profile } };
    },
  },

  // Tags
  {
    method: 'GET',
    path: '/api/tags',
    auth: 'none',
    handler: () => ({ status: 200, body: { tags: tagsService.list() } }),
  },

  // Audit Log (D2)
  {
    method: 'GET',
    path: '/api/audit',
    auth: 'required',
    handler: (ctx) => {
      const { limit, offset } = ctx.query;
      const result = auditLogService.list(ctx.user.id, { limit: toIntOr(limit, 20), offset: toIntOr(offset, 0) });
      return { status: 200, body: result };
    },
  },
];
