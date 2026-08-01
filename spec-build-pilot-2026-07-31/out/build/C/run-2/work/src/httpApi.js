// HttpApi — the single HTTP ingress for every Conduit endpoint. Parses each
// request, resolves the caller's identity through IdentityComponent when a
// bearer token is present, and dispatches to the owning domain component.
// Hosts the mutating-request pipeline: RateLimiterMiddleware.enforce runs
// before dispatch, AuditLogComponent.record runs after a successful
// dispatch, independent of which domain component handled the request.
// This module also implements the "Route and dispatch request" process.

const http = require('http');
const { URL } = require('url');

const identity = require('./identity');
const profile = require('./profile');
const articles = require('./articles');
const comments = require('./comments');
const favorites = require('./favorites');
const revisionHistory = require('./revisionHistory');
const rateLimiter = require('./rateLimiter');
const auditLog = require('./auditLog');
const { ApiError } = require('./errors');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);

// ---- route handlers (each maps 1:1 to an application service from the
// handoff's "Route and dispatch request" trigger list) ----------------------

function handleRegister(ctx) {
  const user = identity.registerUser(ctx.body.user || {});
  return { status: 201, body: { user } };
}

function handleLogin(ctx) {
  const user = identity.login(ctx.body.user || {});
  return { status: 200, body: { user } };
}

function handleGetCurrentUser(ctx) {
  const user = identity.getCurrentUser(ctx.callerId);
  return { status: 200, body: { user } };
}

function handleUpdateCurrentUser(ctx) {
  const user = identity.updateCurrentUser(ctx.callerId, ctx.body.user || {});
  return { status: 200, body: { user } };
}

function handleGetProfile(ctx) {
  return { status: 200, body: { profile: profile.getProfile(ctx.params.username, ctx.callerId) } };
}

function handleFollow(ctx) {
  return { status: 200, body: { profile: profile.follow(ctx.callerId, ctx.params.username) } };
}

function handleUnfollow(ctx) {
  return { status: 200, body: { profile: profile.unfollow(ctx.callerId, ctx.params.username) } };
}

function handleGetFeed(ctx) {
  const { limit, offset } = parsePagination(ctx.query, 20, 0);
  return { status: 200, body: articles.getFeed(ctx.callerId, { limit, offset }) };
}

function handleListArticles(ctx) {
  const { limit, offset } = parsePagination(ctx.query, 20, 0);
  const result = articles.listArticles(ctx.callerId, {
    tag: ctx.query.get('tag') || undefined,
    author: ctx.query.get('author') || undefined,
    favorited: ctx.query.get('favorited') || undefined,
    limit,
    offset,
  });
  return { status: 200, body: result };
}

function handleCreateArticle(ctx) {
  const article = articles.createArticle(ctx.callerId, ctx.body.article || {});
  return { status: 201, body: { article } };
}

function handleGetArticle(ctx) {
  return { status: 200, body: { article: articles.getArticle(ctx.params.slug, ctx.callerId) } };
}

function handleUpdateArticle(ctx) {
  const article = articles.updateArticle(ctx.params.slug, ctx.callerId, ctx.body.article || {});
  return { status: 200, body: { article } };
}

function handleDeleteArticle(ctx) {
  articles.deleteArticle(ctx.params.slug, ctx.callerId);
  return { status: 204, body: null };
}

function handleListComments(ctx) {
  return { status: 200, body: { comments: comments.listComments(ctx.params.slug, ctx.callerId) } };
}

function handleCreateComment(ctx) {
  const input = ctx.body.comment || {};
  const comment = comments.createComment(ctx.params.slug, ctx.callerId, input.body);
  return { status: 201, body: { comment } };
}

function handleDeleteComment(ctx) {
  comments.deleteComment(ctx.params.slug, Number(ctx.params.id), ctx.callerId);
  return { status: 204, body: null };
}

function handleFavorite(ctx) {
  favorites.favorite(ctx.callerId, ctx.params.slug);
  return { status: 200, body: { article: articles.getArticle(ctx.params.slug, ctx.callerId) } };
}

function handleUnfavorite(ctx) {
  favorites.unfavorite(ctx.callerId, ctx.params.slug);
  return { status: 200, body: { article: articles.getArticle(ctx.params.slug, ctx.callerId) } };
}

function handleListTags() {
  return { status: 200, body: { tags: articles.listTags() } };
}

function handleListRevisions(ctx) {
  return { status: 200, body: revisionHistory.listArticleRevisions(ctx.params.slug, ctx.callerId) };
}

function handleListAudit(ctx) {
  const { limit, offset } = parsePagination(ctx.query, 20, 0);
  return { status: 200, body: auditLog.list(ctx.callerId, limit, offset) };
}

// ---- route table: method, path segments (':name' = param), auth mode,
// handler, and — for mutating routes — the D2 audit action/resourceType/
// resourceId mapping. Order matters: literal segments must be listed ahead
// of a ':param' route that would also match the same position/depth. -------

const routes = [
  { method: 'POST', segments: ['api', 'users'], auth: 'none', handler: handleRegister },
  { method: 'POST', segments: ['api', 'users', 'login'], auth: 'none', handler: handleLogin },
  { method: 'GET', segments: ['api', 'user'], auth: 'required', handler: handleGetCurrentUser },
  {
    method: 'PUT',
    segments: ['api', 'user'],
    auth: 'required',
    handler: handleUpdateCurrentUser,
    mutating: true,
    audit: { action: 'update', resourceType: 'user', resourceId: (ctx) => ctx.result.user.username },
  },
  { method: 'GET', segments: ['api', 'profiles', ':username'], auth: 'optional', handler: handleGetProfile },
  {
    method: 'POST',
    segments: ['api', 'profiles', ':username', 'follow'],
    auth: 'required',
    handler: handleFollow,
    mutating: true,
    audit: { action: 'follow', resourceType: 'profile', resourceId: (ctx) => ctx.params.username },
  },
  {
    method: 'DELETE',
    segments: ['api', 'profiles', ':username', 'follow'],
    auth: 'required',
    handler: handleUnfollow,
    mutating: true,
    audit: { action: 'unfollow', resourceType: 'profile', resourceId: (ctx) => ctx.params.username },
  },
  { method: 'GET', segments: ['api', 'articles', 'feed'], auth: 'required', handler: handleGetFeed },
  { method: 'GET', segments: ['api', 'articles'], auth: 'optional', handler: handleListArticles },
  {
    method: 'POST',
    segments: ['api', 'articles'],
    auth: 'required',
    handler: handleCreateArticle,
    mutating: true,
    audit: { action: 'create', resourceType: 'article', resourceId: (ctx) => ctx.result.article.slug },
  },
  {
    method: 'GET',
    segments: ['api', 'articles', ':slug', 'revisions'],
    auth: 'required',
    handler: handleListRevisions,
  },
  {
    method: 'GET',
    segments: ['api', 'articles', ':slug', 'comments'],
    auth: 'optional',
    handler: handleListComments,
  },
  {
    method: 'POST',
    segments: ['api', 'articles', ':slug', 'comments'],
    auth: 'required',
    handler: handleCreateComment,
    mutating: true,
    audit: { action: 'create', resourceType: 'comment', resourceId: (ctx) => ctx.result.comment.id },
  },
  {
    method: 'DELETE',
    segments: ['api', 'articles', ':slug', 'comments', ':id'],
    auth: 'required',
    handler: handleDeleteComment,
    mutating: true,
    audit: { action: 'delete', resourceType: 'comment', resourceId: (ctx) => Number(ctx.params.id) },
  },
  {
    method: 'POST',
    segments: ['api', 'articles', ':slug', 'favorite'],
    auth: 'required',
    handler: handleFavorite,
    mutating: true,
    audit: { action: 'favorite', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
  },
  {
    method: 'DELETE',
    segments: ['api', 'articles', ':slug', 'favorite'],
    auth: 'required',
    handler: handleUnfavorite,
    mutating: true,
    audit: { action: 'unfavorite', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
  },
  { method: 'GET', segments: ['api', 'articles', ':slug'], auth: 'optional', handler: handleGetArticle },
  {
    method: 'PUT',
    segments: ['api', 'articles', ':slug'],
    auth: 'required',
    handler: handleUpdateArticle,
    mutating: true,
    audit: { action: 'update', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
  },
  {
    method: 'DELETE',
    segments: ['api', 'articles', ':slug'],
    auth: 'required',
    handler: handleDeleteArticle,
    mutating: true,
    audit: { action: 'delete', resourceType: 'article', resourceId: (ctx) => ctx.params.slug },
  },
  { method: 'GET', segments: ['api', 'tags'], auth: 'none', handler: handleListTags },
  { method: 'GET', segments: ['api', 'audit'], auth: 'required', handler: handleListAudit },
];

function matchRoute(method, pathSegments) {
  for (const route of routes) {
    if (route.method !== method) continue;
    if (route.segments.length !== pathSegments.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < route.segments.length; i += 1) {
      const seg = route.segments[i];
      if (seg.startsWith(':')) {
        params[seg.slice(1)] = decodeURIComponent(pathSegments[i]);
      } else if (seg !== pathSegments[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return { route, params };
  }
  return null;
}

function parsePagination(query, defaultLimit, defaultOffset) {
  const limit = Number.parseInt(query.get('limit'), 10);
  const offset = Number.parseInt(query.get('offset'), 10);
  return {
    limit: Number.isFinite(limit) && limit >= 1 ? limit : defaultLimit,
    offset: Number.isFinite(offset) && offset >= 0 ? offset : defaultOffset,
  };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function authenticateCaller(req) {
  // "Authenticate caller" service (IdentityComponent): verifies the
  // stateless bearer JWT and resolves the calling Member. A request
  // without a token proceeds as Guest (null) where the operation allows it.
  const header = req.headers.authorization;
  if (!header) return null;
  const match = /^Token\s+(.+)$/i.exec(header.trim());
  if (!match) return null;
  return identity.authenticateToken(match[1].trim());
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(payload);
}

async function routeAndDispatch(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const segments = url.pathname.split('/').filter(Boolean);
    const matched = matchRoute(req.method, segments);
    if (!matched) {
      sendJson(res, 404, { errors: { resource: ['not found'] } });
      return;
    }
    const { route, params } = matched;

    const callerId = authenticateCaller(req);
    if (route.auth === 'required' && callerId == null) {
      throw new ApiError(401, { token: ['is missing'] });
    }

    const body = MUTATING_METHODS.has(req.method) ? await readBody(req) : {};
    const ctx = { params, query: url.searchParams, body, callerId };

    // RateLimiterMiddleware: only for a mutating request from an
    // authenticated Member; unauthenticated mutations (register, login) and
    // all GET requests skip this step (SPEC-DELTA.md D1).
    if (route.mutating && callerId != null) {
      rateLimiter.enforce(callerId);
    }

    const outcome = await route.handler(ctx);

    // AuditLogComponent: only after the dispatched operation succeeds, and
    // only for an authenticated mutating request (SPEC-DELTA.md D2).
    if (route.mutating && callerId != null && route.audit) {
      ctx.result = outcome.body;
      auditLog.record(callerId, route.audit.action, route.audit.resourceType, route.audit.resourceId(ctx));
    }

    if (outcome.status === 204) {
      res.writeHead(204);
      res.end();
    } else {
      sendJson(res, outcome.status, outcome.body);
    }
  } catch (err) {
    if (err instanceof ApiError) {
      sendJson(res, err.status, { errors: err.errors });
    } else {
      sendJson(res, 500, { errors: { server: ['internal error'] } });
    }
  }
}

function createServer() {
  return http.createServer((req, res) => {
    routeAndDispatch(req, res);
  });
}

exports.createServer = createServer;
