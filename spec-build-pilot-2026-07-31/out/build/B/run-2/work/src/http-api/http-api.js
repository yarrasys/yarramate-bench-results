// HttpApi — the single HTTP ingress for every Conduit endpoint. Parses each
// request, resolves the caller's identity through IdentityComponent when a
// bearer token is present, and dispatches to the owning domain component.
// Hosts the mutating-request pipeline where RateLimiterMiddleware and
// AuditLogComponent attach, independent of which domain component ultimately
// handles the request ("Route and dispatch request").
const http = require('http');
const { URL } = require('url');

const identityComponent = require('../identity/identity-component');
const profileComponent = require('../profile/profile-component');
const articlesComponent = require('../articles/articles-component');
const commentsComponent = require('../comments/comments-component');
const favoritesComponent = require('../favorites/favorites-component');
const rateLimiterMiddleware = require('../rate-limiter/rate-limiter-middleware');
const auditLogComponent = require('../audit-log/audit-log-component');
const revisionHistoryComponent = require('../revision-history/revision-history-component');
const { ApiError, unauthorized } = require('../shared/errors');

const MAX_BODY_BYTES = 1_000_000;
const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);

function pagination(query) {
  let limit = parseInt(query.limit, 10);
  if (!Number.isFinite(limit) || limit < 1) limit = 20;
  let offset = parseInt(query.offset, 10);
  if (!Number.isFinite(offset) || offset < 0) offset = 0;
  return { limit, offset };
}

function seg(path) {
  return path.split('/').filter(Boolean);
}

const routes = [
  {
    method: 'POST',
    path: seg('users'),
    auth: 'none',
    handler: (ctx) => ({ status: 201, body: { user: identityComponent.registerUser(ctx.body.user || {}) } }),
  },
  {
    method: 'POST',
    path: seg('users/login'),
    auth: 'none',
    handler: (ctx) => ({ status: 200, body: { user: identityComponent.login(ctx.body.user || {}) } }),
  },
  {
    method: 'GET',
    path: seg('user'),
    auth: 'required',
    handler: (ctx) => ({ status: 200, body: { user: identityComponent.getCurrentUser(ctx.caller.id) } }),
  },
  {
    method: 'PUT',
    path: seg('user'),
    auth: 'required',
    audit: {
      action: 'update',
      resourceType: 'user',
      resourceId: (ctx, result) => result.body.user.username,
    },
    handler: (ctx) => ({
      status: 200,
      body: { user: identityComponent.updateCurrentUser(ctx.caller.id, ctx.body.user || {}) },
    }),
  },
  {
    method: 'GET',
    path: seg('profiles/:username'),
    auth: 'optional',
    handler: (ctx) => ({
      status: 200,
      body: { profile: profileComponent.getProfile(ctx.params.username, ctx.caller && ctx.caller.id) },
    }),
  },
  {
    method: 'POST',
    path: seg('profiles/:username/follow'),
    auth: 'required',
    audit: { action: 'follow', resourceType: 'profile', resourceId: (ctx) => ctx.params.username },
    handler: (ctx) => ({
      status: 200,
      body: { profile: profileComponent.followUser(ctx.caller.id, ctx.params.username) },
    }),
  },
  {
    method: 'DELETE',
    path: seg('profiles/:username/follow'),
    auth: 'required',
    audit: { action: 'unfollow', resourceType: 'profile', resourceId: (ctx) => ctx.params.username },
    handler: (ctx) => ({
      status: 200,
      body: { profile: profileComponent.unfollowUser(ctx.caller.id, ctx.params.username) },
    }),
  },
  {
    method: 'GET',
    path: seg('articles/feed'),
    auth: 'required',
    handler: (ctx) => ({ status: 200, body: articlesComponent.getFeed(ctx.caller.id, pagination(ctx.query)) }),
  },
  {
    method: 'GET',
    path: seg('articles'),
    auth: 'optional',
    handler: (ctx) => ({
      status: 200,
      body: articlesComponent.listArticles(
        {
          tag: ctx.query.tag,
          author: ctx.query.author,
          favorited: ctx.query.favorited,
          ...pagination(ctx.query),
        },
        ctx.caller && ctx.caller.id,
      ),
    }),
  },
  {
    method: 'POST',
    path: seg('articles'),
    auth: 'required',
    audit: { action: 'create', resourceType: 'article', resourceId: (ctx, result) => result.body.article.slug },
    handler: (ctx) => ({
      status: 201,
      body: { article: articlesComponent.createArticle(ctx.caller.id, ctx.body.article || {}) },
    }),
  },
  {
    method: 'GET',
    path: seg('articles/:slug/revisions'),
    auth: 'required',
    handler: (ctx) => ({
      status: 200,
      body: revisionHistoryComponent.listArticleRevisions(ctx.params.slug, ctx.caller.id),
    }),
  },
  {
    method: 'GET',
    path: seg('articles/:slug/comments'),
    auth: 'optional',
    handler: (ctx) => ({
      status: 200,
      body: { comments: commentsComponent.listComments(ctx.params.slug, ctx.caller && ctx.caller.id) },
    }),
  },
  {
    method: 'POST',
    path: seg('articles/:slug/comments'),
    auth: 'required',
    audit: { action: 'create', resourceType: 'comment', resourceId: (ctx, result) => result.body.comment.id },
    handler: (ctx) => ({
      status: 201,
      body: { comment: commentsComponent.createComment(ctx.params.slug, ctx.caller.id, ctx.body.comment || {}) },
    }),
  },
  {
    method: 'DELETE',
    path: seg('articles/:slug/comments/:id'),
    auth: 'required',
    audit: { action: 'delete', resourceType: 'comment', resourceId: (ctx) => ctx.params.id },
    handler: (ctx) => {
      commentsComponent.deleteComment(ctx.params.slug, parseInt(ctx.params.id, 10), ctx.caller.id);
      return { status: 204 };
    },
  },
  {
    method: 'POST',
    path: seg('articles/:slug/favorite'),
    auth: 'required',
    audit: { action: 'favorite', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
    handler: (ctx) => {
      favoritesComponent.favoriteArticle(ctx.caller.id, ctx.params.slug);
      return { status: 200, body: { article: articlesComponent.getArticle(ctx.params.slug, ctx.caller.id) } };
    },
  },
  {
    method: 'DELETE',
    path: seg('articles/:slug/favorite'),
    auth: 'required',
    audit: { action: 'unfavorite', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
    handler: (ctx) => {
      favoritesComponent.unfavoriteArticle(ctx.caller.id, ctx.params.slug);
      return { status: 200, body: { article: articlesComponent.getArticle(ctx.params.slug, ctx.caller.id) } };
    },
  },
  {
    method: 'GET',
    path: seg('articles/:slug'),
    auth: 'optional',
    handler: (ctx) => ({
      status: 200,
      body: { article: articlesComponent.getArticle(ctx.params.slug, ctx.caller && ctx.caller.id) },
    }),
  },
  {
    method: 'PUT',
    path: seg('articles/:slug'),
    auth: 'required',
    audit: { action: 'update', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
    handler: (ctx) => ({
      status: 200,
      body: { article: articlesComponent.updateArticle(ctx.params.slug, ctx.caller.id, ctx.body.article || {}) },
    }),
  },
  {
    method: 'DELETE',
    path: seg('articles/:slug'),
    auth: 'required',
    audit: { action: 'delete', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
    handler: (ctx) => {
      articlesComponent.deleteArticle(ctx.params.slug, ctx.caller.id);
      return { status: 204 };
    },
  },
  {
    method: 'GET',
    path: seg('tags'),
    auth: 'none',
    handler: () => ({ status: 200, body: { tags: articlesComponent.listTags() } }),
  },
  {
    method: 'GET',
    path: seg('audit'),
    auth: 'required',
    handler: (ctx) => ({
      status: 200,
      body: auditLogComponent.listOwnAuditRecords(ctx.caller.id, pagination(ctx.query)),
    }),
  },
];

function matchRoute(method, segments) {
  for (const route of routes) {
    if (route.method !== method) continue;
    if (route.path.length !== segments.length) continue;
    let ok = true;
    for (let i = 0; i < route.path.length; i += 1) {
      const template = route.path[i];
      if (!template.startsWith(':') && template !== segments[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return route;
  }
  return null;
}

function extractParams(route, segments) {
  const params = {};
  route.path.forEach((template, i) => {
    if (template.startsWith(':')) {
      params[template.slice(1)] = decodeURIComponent(segments[i]);
    }
  });
  return params;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new ApiError(413, { body: ['is too large'] }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function resolveCaller(req) {
  const header = req.headers.authorization;
  if (!header) return { caller: null, tokenProvided: false };
  const match = /^\s*Token\s+(.+?)\s*$/i.exec(header);
  const token = match ? match[1] : header.trim();
  const caller = identityComponent.authenticateCaller(token);
  return { caller, tokenProvided: true };
}

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const segments = seg(url.pathname);

    if (segments[0] !== 'api') {
      throw new ApiError(404, { not_found: ['not found'] });
    }
    const routeSegments = segments.slice(1);
    const method = req.method.toUpperCase();

    const route = matchRoute(method, routeSegments);
    if (!route) throw new ApiError(404, { not_found: ['not found'] });

    const rawBody = await readBody(req);
    let body = {};
    if (rawBody) {
      try {
        body = JSON.parse(rawBody);
      } catch {
        body = {};
      }
    }

    const { caller, tokenProvided } = resolveCaller(req);
    if (route.auth === 'required' && !caller) {
      throw unauthorized(tokenProvided ? 'is invalid' : 'is missing');
    }

    const params = extractParams(route, routeSegments);
    const query = Object.fromEntries(url.searchParams.entries());
    const ctx = { params, query, body, caller };

    const isMutating = MUTATING_METHODS.has(method);
    if (isMutating && caller) {
      rateLimiterMiddleware.enforceMutationRateLimit(caller.id);
    }

    const result = route.handler(ctx);

    if (isMutating && caller && route.audit) {
      auditLogComponent.recordMutation(caller.id, {
        action: route.audit.action,
        resourceType: route.audit.resourceType,
        resourceId: String(route.audit.resourceId(ctx, result)),
      });
    }

    res.writeHead(result.status, result.body !== undefined ? { 'Content-Type': 'application/json' } : {});
    res.end(result.body !== undefined ? JSON.stringify(result.body) : undefined);
  } catch (err) {
    if (err instanceof ApiError) {
      res.writeHead(err.status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ errors: err.errors }));
    } else {
      // eslint-disable-next-line no-console
      console.error(err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ errors: { server: ['internal error'] } }));
    }
  }
}

function createServer() {
  return http.createServer((req, res) => {
    handleRequest(req, res);
  });
}

module.exports = { createServer };
