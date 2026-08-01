'use strict';

// API Gateway — the single HTTP entrypoint for every /api request. Verifies
// the bearer token when present and routes to the owning domain service.
// For mutating requests it brackets dispatch with the Rate Limiter
// beforehand and the Audit Log Service after success, so no domain service
// reimplements either cross-cutting concern itself.

const { URL } = require('url');
const { ApiError } = require('../shared/errors');
const { parseJsonBody } = require('../shared/body');
const authService = require('../auth-service');
const auditLogService = require('../audit-log-service');
const rateLimiter = require('../rate-limiter');
const { router } = require('./routes');

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
  });
  res.end(data);
}

async function handle(req, res) {
  try {
    const url = new URL(req.url, 'http://internal');
    const method = req.method.toUpperCase();
    const match = router.match(method, url.pathname);
    if (!match) {
      sendJson(res, 404, { errors: { resource: ['not found'] } });
      return;
    }
    const { route, params } = match;

    const body = ['POST', 'PUT'].includes(method) ? await parseJsonBody(req) : {};

    let user = null;
    const authHeader = req.headers['authorization'];
    if (authHeader) user = authService.verifyToken(authHeader);
    if (route.auth === 'required' && !user) {
      throw new ApiError(401, { token: ['is missing'] });
    }

    // Rate Limiter: gates every mutating request from an authenticated user
    // before dispatch. GET requests and unauthenticated mutations bypass it.
    if (route.mutating && user) rateLimiter.enforce(user.id);

    const ctx = { user, params, query: url.searchParams, body };
    const result = await route.handler(ctx);

    // Audit Log Service: records one entry after a mutating request from an
    // authenticated user completes successfully.
    if (route.mutating && user && route.audit) {
      const meta = route.audit(ctx, result);
      if (meta) auditLogService.record(user.id, meta.action, meta.resourceType, meta.resourceId);
    }

    if (result.status === 204 || result.body === null || result.body === undefined) {
      res.writeHead(result.status);
      res.end();
    } else {
      sendJson(res, result.status, result.body);
    }
  } catch (err) {
    if (err instanceof ApiError) {
      sendJson(res, err.status, { errors: err.errors });
    } else {
      console.error(err);
      sendJson(res, 500, { errors: { server: ['internal error'] } });
    }
  }
}

module.exports = { handle };
