// API Gateway. Single HTTP entrypoint. Routes each request to its owning
// service, and is the only place that renders the GenericErrorModel envelope
// for 4xx/5xx responses. Runs Auth Middleware then Rate Limiter ahead of any
// domain service on every request.
const { ApiError, fieldError } = require('./errors');
const authMiddleware = require('./authMiddleware');
const rateLimiter = require('./rateLimiter');
const { parsePagination } = require('./validate');

const identityService = require('./services/identityService');
const profilesService = require('./services/profilesService');
const articlesService = require('./services/articlesService');
const favoritesService = require('./services/favoritesService');
const commentsService = require('./services/commentsService');
const tagsService = require('./services/tagsService');
const auditLogService = require('./services/auditLogService');
const articleRevisionService = require('./services/articleRevisionService');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);

// Route table. Order matters: more specific static segments (e.g.
// "/articles/feed") must be listed before the parameterized routes they
// would otherwise collide with (e.g. "/articles/:slug").
const routes = [];

function route(method, pattern, auth, handler) {
  const paramNames = [];
  const regexBody = pattern
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (segment.startsWith(':')) {
        paramNames.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  const regex = new RegExp(`^/${regexBody}/?$`);
  routes.push({ method, regex, paramNames, auth, handler });
}

// auth: 'required' | 'optional' | 'none'

route('POST', '/api/users', 'none', ({ body }) => ({
  status: 201,
  body: { user: identityService.register(body.user || {}) },
}));

route('POST', '/api/users/login', 'none', ({ body }) => ({
  status: 200,
  body: { user: identityService.login(body.user || {}) },
}));

route('GET', '/api/user', 'required', ({ user }) => ({
  status: 200,
  body: { user: identityService.getCurrentUser(user) },
}));

route('PUT', '/api/user', 'required', ({ user, body }) => ({
  status: 200,
  body: { user: identityService.updateCurrentUser(user, body.user || {}) },
}));

route('GET', '/api/profiles/:username', 'optional', ({ params, user }) => ({
  status: 200,
  body: { profile: profilesService.getProfile(params.username, user && user.username) },
}));

route('POST', '/api/profiles/:username/follow', 'required', ({ params, user }) => ({
  status: 200,
  body: { profile: profilesService.follow(user, params.username) },
}));

route('DELETE', '/api/profiles/:username/follow', 'required', ({ params, user }) => ({
  status: 200,
  body: { profile: profilesService.unfollow(user, params.username) },
}));

route('GET', '/api/articles/feed', 'required', ({ user, searchParams }) => ({
  status: 200,
  body: articlesService.getFeed(user.username, parsePagination(searchParams)),
}));

route('GET', '/api/articles', 'optional', ({ user, searchParams }) => ({
  status: 200,
  body: articlesService.listArticles(
    {
      tag: searchParams.get('tag') || undefined,
      author: searchParams.get('author') || undefined,
      favorited: searchParams.get('favorited') || undefined,
    },
    user && user.username,
    parsePagination(searchParams)
  ),
}));

route('POST', '/api/articles', 'required', ({ user, body }) => ({
  status: 201,
  body: { article: articlesService.createArticle(user, body.article || {}) },
}));

route('GET', '/api/articles/:slug', 'optional', ({ params, user }) => ({
  status: 200,
  body: { article: articlesService.getArticle(params.slug, user && user.username) },
}));

route('PUT', '/api/articles/:slug', 'required', ({ params, user, body }) => ({
  status: 200,
  body: { article: articlesService.updateArticle(params.slug, user, body.article || {}) },
}));

route('DELETE', '/api/articles/:slug', 'required', ({ params, user }) => {
  articlesService.deleteArticle(params.slug, user);
  return { status: 204 };
});

route('GET', '/api/articles/:slug/revisions', 'required', ({ params, user }) => {
  const authorUsername = articlesService.getAuthorUsername(params.slug);
  if (authorUsername !== user.username) {
    throw fieldError(403, 'article', 'forbidden');
  }
  return { status: 200, body: articleRevisionService.listRevisions(params.slug) };
});

route('GET', '/api/articles/:slug/comments', 'optional', ({ params, user }) => ({
  status: 200,
  body: { comments: commentsService.listComments(params.slug, user && user.username) },
}));

route('POST', '/api/articles/:slug/comments', 'required', ({ params, user, body }) => ({
  status: 201,
  body: { comment: commentsService.createComment(params.slug, user, body.comment || {}) },
}));

route('DELETE', '/api/articles/:slug/comments/:id', 'required', ({ params, user }) => {
  const commentId = Number.parseInt(params.id, 10);
  commentsService.deleteComment(params.slug, commentId, user);
  return { status: 204 };
});

route('POST', '/api/articles/:slug/favorite', 'required', ({ params, user }) => {
  articlesService.assertExists(params.slug);
  favoritesService.favorite(user, params.slug);
  return { status: 200, body: { article: articlesService.getArticle(params.slug, user.username) } };
});

route('DELETE', '/api/articles/:slug/favorite', 'required', ({ params, user }) => {
  articlesService.assertExists(params.slug);
  favoritesService.unfavorite(user, params.slug);
  return { status: 200, body: { article: articlesService.getArticle(params.slug, user.username) } };
});

route('GET', '/api/tags', 'none', () => ({
  status: 200,
  body: { tags: tagsService.listTags() },
}));

route('GET', '/api/audit', 'required', ({ user, searchParams }) => ({
  status: 200,
  body: auditLogService.listForUser(user.username, parsePagination(searchParams)),
}));

function matchRoute(method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const match = r.regex.exec(pathname);
    if (!match) continue;
    const params = {};
    r.paramNames.forEach((name, i) => {
      params[name] = decodeURIComponent(match[i + 1]);
    });
    return { route: r, params };
  }
  return null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(fieldError(422, 'body', 'is invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  if (payload === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const method = req.method.toUpperCase();

  try {
    const matched = matchRoute(method, url.pathname);
    if (!matched) {
      throw fieldError(404, 'resource', 'not found');
    }
    const { route: r, params } = matched;

    const body = MUTATING_METHODS.has(method) ? await readBody(req) : {};

    // Auth Middleware runs first, ahead of Rate Limiter and any domain service.
    let user = null;
    if (r.auth === 'required') {
      user = authMiddleware.authenticateRequest(req);
    } else if (r.auth === 'optional') {
      user = authMiddleware.authenticateOptional(req);
    }

    // Rate Limiter runs after Auth Middleware and before the domain service.
    // It only ever sees requests that already have an authenticated user;
    // registration/login have none and pass through untouched.
    if (user && MUTATING_METHODS.has(method)) {
      rateLimiter.enforce(user.id);
    }

    const result = await r.handler({ params, user, body, searchParams: url.searchParams });
    sendJson(res, result.status, result.body);
  } catch (err) {
    if (err instanceof ApiError) {
      sendJson(res, err.status, { errors: err.errors });
    } else {
      // eslint-disable-next-line no-console
      console.error(err);
      sendJson(res, 500, { errors: { server: ['internal error'] } });
    }
  }
}

module.exports = { handleRequest };
