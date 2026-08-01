'use strict';

// HTTP Gateway: routes requests to handlers, parses/validates JSON request
// bodies, serializes responses, and translates thrown domain errors into the
// standard `{ "errors": { field: [messages] } }` envelope with the correct
// status code.

const { URL } = require('url');
const routes = require('./routes');
const authMiddleware = require('../middleware/authMiddleware');
const rateLimiter = require('../middleware/rateLimiter');
const { AppError, rateLimitError, notFoundError } = require('./errors');

function matchRoute(method, segments) {
  for (const route of routes) {
    if (route.method !== method) continue;
    if (route.path.length !== segments.length) continue;
    const params = {};
    let matched = true;
    for (let i = 0; i < route.path.length; i++) {
      const part = route.path[i];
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
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        resolve({});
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
  const json = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(json);
}

async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const segments = url.pathname.split('/').filter(Boolean);

    if (segments[0] !== 'api') {
      throw notFoundError({ resource: ['not found'] });
    }
    const apiSegments = segments.slice(1);

    const match = matchRoute(req.method, apiSegments);
    if (!match) {
      throw notFoundError({ resource: ['not found'] });
    }
    const { route, params } = match;

    const query = Object.fromEntries(url.searchParams.entries());
    const body = ['POST', 'PUT'].includes(req.method) ? await readBody(req) : {};

    const user = authMiddleware.resolve(req, route.auth);

    if (route.mutating && user) {
      if (!rateLimiter.allow(user.id)) {
        throw rateLimitError();
      }
    }

    const ctx = { params, query, body, user };
    const result = route.handler(ctx);
    send(res, result.status, result.body);
  } catch (err) {
    if (err instanceof AppError) {
      send(res, err.status, { errors: err.errors });
      return;
    }
    // eslint-disable-next-line no-console
    console.error(err);
    send(res, 500, { errors: { server: ['internal error'] } });
  }
}

module.exports = { handleRequest };
