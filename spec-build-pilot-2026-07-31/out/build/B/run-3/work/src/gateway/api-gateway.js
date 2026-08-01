// API Gateway — the single HTTP entrypoint for every /api request. Verifies
// the bearer token when present and routes to the owning domain service.
// For mutating requests it brackets dispatch with the Rate Limiter
// beforehand and the Audit Log Service after success, so no domain service
// reimplements either cross-cutting concern itself.
//
// "Route Request" (resolve + dispatch, gating mutations through the rate
// limiter first) is implemented by dispatch() below.
const { URL } = require('url');
const authService = require('../auth-service/auth-service');
const profileService = require('../profile-service/profile-service');
const articleService = require('../article-service/article-service');
const commentService = require('../comment-service/comment-service');
const revisionService = require('../revision-service/revision-service');
const rateLimiter = require('../rate-limiter/rate-limiter');
const auditLogService = require('../audit-log-service/audit-log-service');
const { readBody, sendJson } = require('../lib/http');
const { ApiError, UnauthorizedError } = require('../lib/errors');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);

// Route table. Order matters: literal segments must be listed ahead of
// dynamic (":param") siblings at the same depth so the first match wins.
const routes = [
  { method: 'POST', path: '/api/users', auth: 'none',
    handler: (ctx) => ({ status: 201, body: { user: authService.register(ctx.body.user || {}) } }) },

  { method: 'POST', path: '/api/users/login', auth: 'none',
    handler: (ctx) => ({ status: 200, body: { user: authService.login(ctx.body.user || {}) } }) },

  { method: 'GET', path: '/api/user', auth: 'required',
    handler: (ctx) => ({ status: 200, body: { user: authService.getCurrentUser(ctx.userId) } }) },

  { method: 'PUT', path: '/api/user', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 200, body: { user: authService.updateCurrentUser(ctx.userId, ctx.body.user || {}) } }),
    audit: (ctx, result) => ({ action: 'update', resourceType: 'user', resourceId: result.user.username }) },

  { method: 'GET', path: '/api/articles/feed', auth: 'required',
    handler: (ctx) => ({ status: 200, body: articleService.feed(ctx.userId, ctx.query) }) },

  { method: 'POST', path: '/api/articles', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 201, body: { article: articleService.create(ctx.userId, ctx.body.article || {}) } }),
    audit: (ctx, result) => ({ action: 'create', resourceType: 'article', resourceId: result.article.slug }) },

  { method: 'GET', path: '/api/articles', auth: 'optional',
    handler: (ctx) => ({ status: 200, body: articleService.list(ctx.query, ctx.userId) }) },

  { method: 'GET', path: '/api/articles/:slug/revisions', auth: 'required',
    handler: (ctx) => ({ status: 200, body: revisionService.listRevisions(ctx.params.slug, ctx.userId) }) },

  { method: 'GET', path: '/api/articles/:slug/comments', auth: 'optional',
    handler: (ctx) => ({ status: 200, body: { comments: commentService.list(ctx.params.slug, ctx.userId) } }) },

  { method: 'POST', path: '/api/articles/:slug/comments', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 201, body: { comment: commentService.create(ctx.params.slug, ctx.userId, (ctx.body.comment || {}).body, ctx.userId) } }),
    audit: (ctx, result) => ({ action: 'create', resourceType: 'comment', resourceId: result.comment.id }) },

  { method: 'DELETE', path: '/api/articles/:slug/comments/:id', auth: 'required', mutating: true,
    handler: (ctx) => {
      commentService.remove(ctx.params.slug, parseInt(ctx.params.id, 10), ctx.userId);
      return { status: 204 };
    },
    audit: (ctx) => ({ action: 'delete', resourceType: 'comment', resourceId: ctx.params.id }) },

  { method: 'POST', path: '/api/articles/:slug/favorite', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 200, body: { article: articleService.favorite(ctx.params.slug, ctx.userId) } }),
    audit: (ctx) => ({ action: 'favorite', resourceType: 'article', resourceId: ctx.params.slug }) },

  { method: 'DELETE', path: '/api/articles/:slug/favorite', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 200, body: { article: articleService.unfavorite(ctx.params.slug, ctx.userId) } }),
    audit: (ctx) => ({ action: 'unfavorite', resourceType: 'article', resourceId: ctx.params.slug }) },

  { method: 'GET', path: '/api/articles/:slug', auth: 'optional',
    handler: (ctx) => ({ status: 200, body: { article: articleService.getBySlug(ctx.params.slug, ctx.userId) } }) },

  { method: 'PUT', path: '/api/articles/:slug', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 200, body: { article: articleService.update(ctx.params.slug, ctx.userId, ctx.body.article || {}) } }),
    audit: (ctx) => ({ action: 'update', resourceType: 'article', resourceId: ctx.params.slug }) },

  { method: 'DELETE', path: '/api/articles/:slug', auth: 'required', mutating: true,
    handler: (ctx) => {
      articleService.remove(ctx.params.slug, ctx.userId);
      return { status: 204 };
    },
    audit: (ctx) => ({ action: 'delete', resourceType: 'article', resourceId: ctx.params.slug }) },

  { method: 'GET', path: '/api/profiles/:username', auth: 'optional',
    handler: (ctx) => ({ status: 200, body: { profile: profileService.getProfile(ctx.params.username, ctx.userId) } }) },

  { method: 'POST', path: '/api/profiles/:username/follow', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 200, body: { profile: profileService.follow(ctx.params.username, ctx.userId) } }),
    audit: (ctx) => ({ action: 'follow', resourceType: 'profile', resourceId: ctx.params.username }) },

  { method: 'DELETE', path: '/api/profiles/:username/follow', auth: 'required', mutating: true,
    handler: (ctx) => ({ status: 200, body: { profile: profileService.unfollow(ctx.params.username, ctx.userId) } }),
    audit: (ctx) => ({ action: 'unfollow', resourceType: 'profile', resourceId: ctx.params.username }) },

  { method: 'GET', path: '/api/tags', auth: 'none',
    handler: () => ({ status: 200, body: { tags: articleService.listTags() } }) },

  { method: 'GET', path: '/api/audit', auth: 'required',
    handler: (ctx) => ({ status: 200, body: auditLogService.list(ctx.userId, parsePaging(ctx.query)) }) },
];

function parsePaging(query) {
  const limit = query.limit !== undefined ? parseInt(query.limit, 10) : 20;
  const offset = query.offset !== undefined ? parseInt(query.offset, 10) : 0;
  return {
    limit: Number.isNaN(limit) ? 20 : limit,
    offset: Number.isNaN(offset) ? 0 : offset,
  };
}

function matchRoute(method, segments) {
  for (const route of routes) {
    if (route.method !== method) continue;
    const routeSegments = route.path.split('/').filter(Boolean);
    if (routeSegments.length !== segments.length) continue;

    const params = {};
    let matched = true;
    for (let i = 0; i < routeSegments.length; i += 1) {
      const rs = routeSegments[i];
      if (rs.startsWith(':')) {
        params[rs.slice(1)] = decodeURIComponent(segments[i]);
      } else if (rs !== segments[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { route, params };
  }
  return null;
}

function authenticate(req) {
  const header = req.headers['authorization'];
  if (!header) return null;
  const match = /^Token\s+(.+)$/i.exec(header.trim());
  const token = match ? match[1] : header.trim();
  const payload = authService.verifyToken(token);
  if (!payload) throw new UnauthorizedError('token', 'is invalid');
  const user = authService.getById(payload.sub);
  if (!user) throw new UnauthorizedError('token', 'is invalid');
  return user;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const segments = url.pathname.split('/').filter(Boolean);
  const query = Object.fromEntries(url.searchParams.entries());

  try {
    const match = matchRoute(req.method, segments);
    if (!match) {
      sendJson(res, 404, { errors: { resource: ['not found'] } });
      return;
    }
    const { route, params } = match;

    const user = authenticate(req);
    if (route.auth === 'required' && !user) throw new UnauthorizedError();

    const body = MUTATING_METHODS.has(req.method) ? await readBody(req) : {};
    const ctx = { params, query, body, user, userId: user ? user.id : null };

    // Enforce mutation rate limit: gates every mutating request from an
    // authenticated user before dispatch continues. Unauthenticated
    // mutations (register, login) never reach a route with auth !== 'none',
    // so they are exempt by construction.
    if (route.mutating && user) {
      rateLimiter.enforce(user.id);
    }

    const { status, body: responseBody } = route.handler(ctx);

    // Record audit entry: only after the mutating request has completed
    // successfully, and only for authenticated callers.
    if (route.mutating && user && route.audit) {
      const { action, resourceType, resourceId } = route.audit(ctx, responseBody);
      auditLogService.record(user.id, action, resourceType, resourceId);
    }

    sendJson(res, status, responseBody);
  } catch (err) {
    if (err instanceof ApiError) {
      sendJson(res, err.status, { errors: err.errors });
      return;
    }
    // eslint-disable-next-line no-console
    console.error(err);
    sendJson(res, 500, { errors: { server: ['internal error'] } });
  }
}

module.exports = { handle };
