'use strict';

const http = require('http');
const { URL } = require('url');
const { ApiError } = require('./errors');
const authMiddleware = require('../auth-middleware');
const rateLimiter = require('../rate-limiter');
const { routes } = require('./routes');

// API Gateway: the single HTTP entrypoint. Routes each request to its
// owning service, and is the only place that renders the GenericErrorModel
// envelope for 4xx/5xx responses. Runs Auth Middleware then Rate Limiter
// ahead of any domain service on every request.

function matchRoute(method, segments) {
  for (const route of routes) {
    if (route.method !== method) continue;
    if (route.segments.length !== segments.length) continue;
    const params = {};
    let matched = true;
    for (let i = 0; i < route.segments.length; i++) {
      const part = route.segments[i];
      if (part.startsWith(':')) {
        params[part.slice(1)] = decodeURIComponent(segments[i]);
      } else if (part !== segments[i]) {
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
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve(undefined);
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ApiError(422, { body: ['is not valid JSON'] }));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const data = payload === null || payload === undefined ? '' : JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(data);
}

async function dispatch(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const segments = url.pathname.split('/').filter(Boolean);

  if (segments[0] !== 'api') {
    sendJson(res, 404, { errors: { resource: ['not found'] } });
    return;
  }
  const routeSegments = segments.slice(1);

  const found = matchRoute(req.method, routeSegments);
  if (!found) {
    sendJson(res, 404, { errors: { resource: ['not found'] } });
    return;
  }
  const { route, params } = found;

  const query = Object.fromEntries(url.searchParams.entries());

  try {
    const body = ['POST', 'PUT'].includes(req.method) ? await readBody(req) : undefined;

    let result;
    if (route.custom) {
      // Handle Update Article Request already performs the Auth
      // Middleware -> Rate Limiter -> domain service sequence itself.
      result = route.custom(req, params, query, body);
    } else {
      const user = authMiddleware.authenticateRequest(req, route.auth === 'required');
      rateLimiter.enforce(user && user.id, req.method);
      result = route.handler(req, params, query, body, user);
    }

    if (result === null) {
      res.writeHead(204);
      res.end();
      return;
    }
    sendJson(res, route.status || 200, result);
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

function createServer() {
  return http.createServer((req, res) => {
    dispatch(req, res).catch((err) => {
      // eslint-disable-next-line no-console
      console.error(err);
      sendJson(res, 500, { errors: { server: ['internal error'] } });
    });
  });
}

module.exports = { createServer };
