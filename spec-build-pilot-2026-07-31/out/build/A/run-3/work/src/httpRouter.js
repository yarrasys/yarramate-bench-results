'use strict';

// HTTP Router (see handoff/DESIGN.md).
// Maps method+path to a handler; owns the route table, path/query
// parameter parsing, and request-body JSON parsing. Wires in Auth
// Middleware, Rate Limit Middleware, and Audit Middleware around the
// handler in the order the design specifies:
//
//   Router -> Auth Middleware -> Rate Limit Middleware -> Handler
//          -> Audit Middleware -> Response

const { URL } = require('url');
const { routes } = require('./routes');
const authMiddleware = require('./middleware/authMiddleware');
const rateLimitMiddleware = require('./middleware/rateLimitMiddleware');
const auditMiddleware = require('./middleware/auditMiddleware');
const { AppError, Errors } = require('./errors');

function compileRoute(route) {
  const paramNames = [];
  const pattern = route.path
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        paramNames.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { ...route, regex: new RegExp(`^${pattern}$`), paramNames };
}

const compiledRoutes = routes.map(compileRoute);

function matchRoute(method, pathname) {
  for (const route of compiledRoutes) {
    if (route.method !== method) continue;
    const match = route.regex.exec(pathname);
    if (!match) continue;
    const params = {};
    route.paramNames.forEach((name, i) => {
      params[name] = decodeURIComponent(match[i + 1]);
    });
    return { route, params };
  }
  return null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseJsonBody(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function send(res, status, body) {
  if (body === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }
  const json = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(json);
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const query = Object.fromEntries(url.searchParams.entries());

  // Always drain the request body first, regardless of what happens next -
  // otherwise an early throw (missing auth, rate limit) leaves unread bytes
  // on a keep-alive socket and stalls the next request on that connection.
  const raw = await readBody(req);

  try {
    const matched = matchRoute(req.method, url.pathname);
    if (!matched) {
      send(res, 404, { errors: { resource: ['not found'] } });
      return;
    }
    const { route, params } = matched;

    const userId = authMiddleware.resolveUserId(req, route.authMode);
    rateLimitMiddleware.enforce(req.method, userId);

    const payload = parseJsonBody(raw);

    const result = route.handler({ params, query, payload, userId });
    auditMiddleware.recordIfApplicable(route, userId, params, result.body);
    send(res, result.status, result.body);
  } catch (err) {
    if (err instanceof AppError) {
      send(res, err.status, { errors: err.errors });
      return;
    }
    const unexpected = Errors.validation('server', 'internal error');
    send(res, 500, { errors: unexpected.errors });
    // eslint-disable-next-line no-console
    console.error(err);
  }
}

module.exports = { handleRequest };
