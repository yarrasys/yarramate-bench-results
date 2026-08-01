'use strict';

// Rate Limiter (D1) — enforces at most 60 mutating (POST/PUT/DELETE)
// requests per authenticated user per rolling 60-second window. Only
// applies once a request has an authenticated user; registration and
// login pass through untouched (they have no user to attribute). Runs
// after Auth Middleware and before the domain service.

const { rateLimited } = require('../lib/apiError');

const WINDOW_MS = 60_000;
const LIMIT = 60;

// Rate Limit Window store: userId -> number[] (timestamps, ms), holds
// no domain data, only counters.
const windowsByUser = new Map();

function enforceRateLimit(userId) {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const existing = windowsByUser.get(userId) || [];
  const withinWindow = existing.filter((t) => t > cutoff);

  if (withinWindow.length >= LIMIT) {
    windowsByUser.set(userId, withinWindow);
    throw rateLimited();
  }

  withinWindow.push(now);
  windowsByUser.set(userId, withinWindow);
}

module.exports = { enforceRateLimit };
