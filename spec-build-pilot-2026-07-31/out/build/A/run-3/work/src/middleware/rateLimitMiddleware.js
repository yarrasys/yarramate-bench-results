'use strict';

// Rate Limit Middleware (D1, see handoff/DESIGN.md).
// Positioned after Auth Middleware (needs the resolved user id) and before
// the handler. Never touches domain tables - only sees the resolved user
// id and the HTTP method.

const rateLimiterStore = require('../rateLimiterStore');
const { Errors } = require('../errors');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);

function enforce(method, userId) {
  // Not authenticated (e.g. register/login) or not a mutation: pass through.
  if (userId == null || !MUTATING_METHODS.has(method)) return;
  if (!rateLimiterStore.tryRecord(userId)) throw Errors.rateLimit();
}

module.exports = { enforce };
