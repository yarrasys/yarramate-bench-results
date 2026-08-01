// API Gateway route table. Routes each request to its owning service.
// authRequirement: 'required' | 'optional' | 'none' (register/login).
// mutating: true for POST/PUT/DELETE that go through the Rate Limiter
// (register/login are POST but marked non-mutating here since D1 exempts
// unauthenticated requests outright — they never reach the limiter).
const identityService = require('../identityService');
const profilesService = require('../profilesService');
const articlesService = require('../articlesService');
const commentsService = require('../commentsService');
const tagsService = require('../tagsService');
const auditLogService = require('../auditLogService');

function parsePagination(query) {
  const limit = query.limit !== undefined ? parseInt(query.limit, 10) : 20;
  const offset = query.offset !== undefined ? parseInt(query.offset, 10) : 0;
  return {
    limit: Number.isFinite(limit) && limit >= 0 ? limit : 20,
    offset: Number.isFinite(offset) && offset >= 0 ? offset : 0,
  };
}

const routes = [
  {
    method: 'POST',
    path: '/api/users',
    authRequirement: 'none',
    mutating: false,
    handler: (ctx) => ({ status: 201, body: { user: identityService.register(ctx.body.user || {}) } }),
  },
  {
    method: 'POST',
    path: '/api/users/login',
    authRequirement: 'none',
    mutating: false,
    handler: (ctx) => ({ status: 200, body: { user: identityService.login(ctx.body.user || {}) } }),
  },
  {
    method: 'GET',
    path: '/api/user',
    authRequirement: 'required',
    mutating: false,
    handler: (ctx) => ({ status: 200, body: { user: identityService.getCurrentUser(ctx.user.id) } }),
  },
  {
    method: 'PUT',
    path: '/api/user',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({ status: 200, body: { user: identityService.updateCurrentUser(ctx.user.id, ctx.body.user || {}) } }),
  },
  {
    method: 'GET',
    path: '/api/audit',
    authRequirement: 'required',
    mutating: false,
    handler: (ctx) => {
      const { limit, offset } = parsePagination(ctx.query);
      return { status: 200, body: auditLogService.listForUser(ctx.user.id, limit, offset) };
    },
  },
  {
    method: 'GET',
    path: '/api/profiles/:username',
    authRequirement: 'optional',
    mutating: false,
    handler: (ctx) => ({
      status: 200,
      body: { profile: profilesService.getProfile(ctx.params.username, ctx.user && ctx.user.id) },
    }),
  },
  {
    method: 'POST',
    path: '/api/profiles/:username/follow',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({ status: 200, body: { profile: profilesService.follow(ctx.user.id, ctx.params.username) } }),
  },
  {
    method: 'DELETE',
    path: '/api/profiles/:username/follow',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({ status: 200, body: { profile: profilesService.unfollow(ctx.user.id, ctx.params.username) } }),
  },
  {
    method: 'GET',
    path: '/api/articles/feed',
    authRequirement: 'required',
    mutating: false,
    handler: (ctx) => ({ status: 200, body: articlesService.getFeed(ctx.user.id, parsePagination(ctx.query)) }),
  },
  {
    method: 'GET',
    path: '/api/articles',
    authRequirement: 'optional',
    mutating: false,
    handler: (ctx) => {
      const { limit, offset } = parsePagination(ctx.query);
      return {
        status: 200,
        body: articlesService.listArticles(ctx.user && ctx.user.id, {
          tag: ctx.query.tag,
          author: ctx.query.author,
          favorited: ctx.query.favorited,
          limit,
          offset,
        }),
      };
    },
  },
  {
    method: 'POST',
    path: '/api/articles',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({ status: 201, body: { article: articlesService.createArticle(ctx.user.id, ctx.body.article || {}) } }),
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/revisions',
    authRequirement: 'required',
    mutating: false,
    handler: (ctx) => ({ status: 200, body: articlesService.getRevisions(ctx.user.id, ctx.params.slug) }),
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/comments',
    authRequirement: 'optional',
    mutating: false,
    handler: (ctx) => ({
      status: 200,
      body: { comments: commentsService.listComments(ctx.user && ctx.user.id, ctx.params.slug) },
    }),
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/comments',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({
      status: 201,
      body: { comment: commentsService.createComment(ctx.user.id, ctx.params.slug, ctx.body.comment || {}) },
    }),
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/comments/:id',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => {
      commentsService.deleteComment(ctx.user.id, ctx.params.slug, parseInt(ctx.params.id, 10));
      return { status: 204, body: null };
    },
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/favorite',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({ status: 200, body: { article: articlesService.favoriteArticle(ctx.user.id, ctx.params.slug) } }),
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/favorite',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({ status: 200, body: { article: articlesService.unfavoriteArticle(ctx.user.id, ctx.params.slug) } }),
  },
  {
    method: 'GET',
    path: '/api/articles/:slug',
    authRequirement: 'optional',
    mutating: false,
    handler: (ctx) => ({ status: 200, body: { article: articlesService.getArticle(ctx.user && ctx.user.id, ctx.params.slug) } }),
  },
  {
    method: 'PUT',
    path: '/api/articles/:slug',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => ({
      status: 200,
      body: { article: articlesService.updateArticle(ctx.user.id, ctx.params.slug, ctx.body.article || {}) },
    }),
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug',
    authRequirement: 'required',
    mutating: true,
    handler: (ctx) => {
      articlesService.deleteArticle(ctx.user.id, ctx.params.slug);
      commentsService.deleteForArticle(ctx.params.slug);
      return { status: 204, body: null };
    },
  },
  {
    method: 'GET',
    path: '/api/tags',
    authRequirement: 'none',
    mutating: false,
    handler: () => ({ status: 200, body: { tags: tagsService.getTags() } }),
  },
];

module.exports = routes;
