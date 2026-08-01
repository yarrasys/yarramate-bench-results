// Rate Limiter (D1). Enforces: at most 60 mutating (POST/PUT/DELETE)
// requests per authenticated user per rolling 60-second window. Only
// applies once a request has an authenticated user; registration and
// login pass through untouched (the gateway never calls this for them).
const { RateLimitError } = require('../gateway/errors');

const WINDOW_MS = 60_000;
const LIMIT = 60;

// Owned store: Rate Limit Window (per-user timestamps of mutating requests)
const timestampsByUser = new Map();

function enforce(userId) {
  const now = Date.now();
  const existing = timestampsByUser.get(userId) || [];
  const recent = existing.filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    timestampsByUser.set(userId, recent);
    throw new RateLimitError();
  }
  recent.push(now);
  timestampsByUser.set(userId, recent);
}

module.exports = { enforce };
