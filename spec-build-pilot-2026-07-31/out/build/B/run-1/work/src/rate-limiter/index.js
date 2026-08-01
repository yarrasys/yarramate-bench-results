'use strict';

const { ApiError } = require('../api-gateway/errors');

// Rate Limiter (D1). Owns the "Rate Limit Window" store: per-user mutating
// request timestamps used to evaluate the rolling 60s/60-request boundary.
// Holds no domain data.
const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE']);
const LIMIT = 60;
const WINDOW_MS = 60_000;

const windowsByUser = new Map();

// Enforce Rate Limit: runs only for an authenticated mutating request, after
// Authenticate Request has succeeded. Registration and login never reach
// here — they have no authenticated user.
function enforce(userId, method) {
  if (!userId || !MUTATING_METHODS.has(method)) return;

  const now = Date.now();
  const timestamps = (windowsByUser.get(userId) || []).filter((ts) => now - ts < WINDOW_MS);

  if (timestamps.length >= LIMIT) {
    windowsByUser.set(userId, timestamps);
    throw new ApiError(429, { 'rate-limit': ['too many mutating requests'] });
  }

  timestamps.push(now);
  windowsByUser.set(userId, timestamps);
}

module.exports = { enforce };
