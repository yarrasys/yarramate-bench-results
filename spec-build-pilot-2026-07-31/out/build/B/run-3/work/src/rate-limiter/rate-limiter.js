// Rate Limiter (SPEC-DELTA D1) — cross-cutting middleware invoked by the API
// Gateway before dispatching any mutating (POST/PUT/DELETE) request from an
// authenticated user. Tracks each user's mutation timestamps in a rolling
// 60-second window and rejects the request with 429 once the 60th mutation
// in the window would be exceeded. Owns "Rate limit window".
const { RateLimitError } = require('../lib/errors');

const WINDOW_MS = 60_000;
const LIMIT = 60;

// userId -> array of mutation timestamps (ms) within the rolling window
const windowsByUser = new Map();

function enforce(userId) {
  const now = Date.now();
  const timestamps = (windowsByUser.get(userId) || []).filter(
    (t) => now - t < WINDOW_MS
  );

  if (timestamps.length >= LIMIT) {
    windowsByUser.set(userId, timestamps);
    throw new RateLimitError();
  }

  timestamps.push(now);
  windowsByUser.set(userId, timestamps);
}

module.exports = { enforce };
