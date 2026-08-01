// Rate Limiter component (D1). Enforces at most 60 mutating (POST/PUT/DELETE)
// requests per authenticated user per rolling 60-second window. Runs after
// Auth Middleware and before any domain service -- it only ever sees
// requests that already have an authenticated user. Reads/writes the Rate
// Limit Window: a per-user record of mutating-request timestamps, holding no
// domain data, only counters.
const { ApiError } = require('./errors');

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 60;

// userId -> timestamps[] of mutating requests inside the current window.
const windowsByUser = new Map();

function enforce(userId) {
  const now = Date.now();
  let timestamps = windowsByUser.get(userId);
  if (!timestamps) {
    timestamps = [];
    windowsByUser.set(userId, timestamps);
  }
  const cutoff = now - WINDOW_MS;
  while (timestamps.length > 0 && timestamps[0] <= cutoff) {
    timestamps.shift();
  }
  if (timestamps.length >= MAX_REQUESTS) {
    throw new ApiError(429, { 'rate-limit': ['too many mutating requests'] });
  }
  timestamps.push(now);
}

module.exports = { enforce };
