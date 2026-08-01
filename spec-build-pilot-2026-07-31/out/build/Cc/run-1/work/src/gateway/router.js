// API Gateway: single HTTP entrypoint. Routes each request to its owning
// service, and is the only place that renders the GenericErrorModel
// envelope for 4xx/5xx responses. Runs Auth Middleware then Rate Limiter
// ahead of any domain service on every request.
const { URL } = require('url');
const routes = require('./routes');
const authMiddleware = require('../authMiddleware');
const rateLimiter = require('../rateLimiter');
const { ApiError } = require('./errors');

function matchRoute(method, pathname) {
  const segments = pathname.split('/').filter(Boolean);
  for (const route of routes) {
    if (route.method !== method) continue;
    const routeSegments = route.path.split('/').filter(Boolean);
    if (routeSegments.length !== segments.length) continue;

    const params = {};
    let matched = true;
    for (let i = 0; i < routeSegments.length; i++) {
      const routeSeg = routeSegments[i];
      if (routeSeg.startsWith(':')) {
        params[routeSeg.slice(1)] = decodeURIComponent(segments[i]);
      } else if (routeSeg !== segments[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { route, params };
  }
  return null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const data = payload === null || payload === undefined ? '' : JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(data);
}

async function handle(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const match = matchRoute(req.method, url.pathname);
    if (!match) {
      return sendJson(res, 404, { errors: { resource: ['not found'] } });
    }
    const { route, params } = match;

    const query = Object.fromEntries(url.searchParams.entries());

    let body = {};
    const raw = await readBody(req);
    if (raw && raw.trim().length > 0) {
      try {
        body = JSON.parse(raw);
      } catch {
        return sendJson(res, 422, { errors: { body: ['is invalid JSON'] } });
      }
    }

    const user = authMiddleware.authenticate(req.headers.authorization, route.authRequirement);

    if (route.mutating && user) {
      rateLimiter.enforce(user.id);
    }

    const ctx = { params, query, body, user };
    const result = await route.handler(ctx);

    if (result.status === 204 || result.body === null || result.body === undefined) {
      res.writeHead(result.status);
      res.end();
      return;
    }
    sendJson(res, result.status, result.body);
  } catch (err) {
    if (err instanceof ApiError) {
      return sendJson(res, err.status, { errors: err.fields });
    }
    // eslint-disable-next-line no-console
    console.error(err);
    sendJson(res, 500, { errors: { server: ['internal error'] } });
  }
}

module.exports = { handle };
