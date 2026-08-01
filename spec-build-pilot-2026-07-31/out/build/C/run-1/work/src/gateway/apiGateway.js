'use strict';

// API Gateway — the single HTTP entrypoint. Routes each request to its
// owning service, and is the only place that renders the
// GenericErrorModel envelope for 4xx/5xx responses. Runs Auth
// Middleware then Rate Limiter ahead of any domain service on every
// request.

const { URL } = require('node:url');
const routes = require('./routes');
const { authenticateRequest } = require('../middleware/authMiddleware');
const { enforceRateLimit } = require('../middleware/rateLimiter');
const { ApiError } = require('../lib/apiError');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);

function compileRoute(route) {
  const segments = route.path.split('/').filter(Boolean);
  return { ...route, segments };
}

const compiledRoutes = routes.map(compileRoute);

function matchRoute(method, pathname) {
  const requestSegments = pathname.split('/').filter(Boolean);
  for (const route of compiledRoutes) {
    if (route.method !== method) continue;
    if (route.segments.length !== requestSegments.length) continue;

    const params = {};
    let matched = true;
    for (let i = 0; i < route.segments.length; i += 1) {
      const routeSeg = route.segments[i];
      const reqSeg = requestSegments[i];
      if (routeSeg.startsWith(':')) {
        params[routeSeg.slice(1)] = decodeURIComponent(reqSeg);
      } else if (routeSeg !== reqSeg) {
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
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new ApiError(422, { body: ['is not valid JSON'] }));
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, body) {
  if (body === null || body === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const match = matchRoute(req.method, url.pathname);

  if (!match) {
    send(res, 404, { errors: { resource: ['not found'] } });
    return;
  }

  const { route, params } = match;

  try {
    const body = MUTATING_METHODS.has(req.method) ? await readBody(req) : {};
    const query = Object.fromEntries(url.searchParams.entries());

    const user = authenticateRequest(req.headers.authorization, route.auth === 'required');

    if (MUTATING_METHODS.has(req.method) && user) {
      enforceRateLimit(user.id);
    }

    const ctx = { params, query, body, user };
    const result = route.handler(ctx);
    send(res, result.status, result.body);
  } catch (err) {
    if (err instanceof ApiError) {
      send(res, err.status, { errors: err.errors });
      return;
    }
    // eslint-disable-next-line no-console
    console.error(err);
    send(res, 500, { errors: { server: ['internal error'] } });
  }
}

module.exports = { handleRequest };
