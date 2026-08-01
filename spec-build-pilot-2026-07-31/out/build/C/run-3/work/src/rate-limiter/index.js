'use strict';

// Rate Limiter — cross-cutting middleware invoked by the API Gateway before
// dispatching any mutating (POST/PUT/DELETE) request from an authenticated
// user. Tracks each user's mutation timestamps in a rolling 60-second
// window ("Rate limit window" data object) and rejects the request with
// 429 once the 60th mutation in the window would be exceeded.

const { ApiError } = require('../shared/errors');

const WINDOW_MS = 60_000;
const LIMIT = 60;

const timestampsByUser = new Map();

function enforce(userId) {
  const now = Date.now();
  let timestamps = (timestampsByUser.get(userId) || []).filter((ts) => now - ts < WINDOW_MS);

  if (timestamps.length >= LIMIT) {
    timestampsByUser.set(userId, timestamps);
    throw new ApiError(429, { 'rate-limit': ['too many mutating requests'] });
  }

  timestamps.push(now);
  timestampsByUser.set(userId, timestamps);
}

module.exports = { enforce };
