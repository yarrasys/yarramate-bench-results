const { buildEnvelope } = require('../errors/errorMapper');

// Rate Limit Middleware (D1): 60 mutating requests per rolling 60s window,
// per authenticated user. Sits after Auth Middleware, before any handler
// runs. Owns its own counter store; no other component reads or writes it.
// In-memory Map is a deliberate single-process choice -- see DEVIATIONS.md
// for the horizontal-scaling caveat the design calls out explicitly.

const WINDOW_MS = 60_000;
const LIMIT = 60;
const windowsByUser = new Map();

function isMutating(method) {
  return method === 'POST' || method === 'PUT' || method === 'DELETE';
}

// Records the attempt as it enters the middleware (not after the handler
// succeeds), so a request that will fail downstream still counts.
function checkAndRecord(userId, method) {
  if (userId == null || !isMutating(method)) return true;

  const now = Date.now();
  let timestamps = windowsByUser.get(userId);
  if (!timestamps) {
    timestamps = [];
    windowsByUser.set(userId, timestamps);
  }
  while (timestamps.length && now - timestamps[0] > WINDOW_MS) timestamps.shift();

  if (timestamps.length >= LIMIT) return false;
  timestamps.push(now);
  return true;
}

function rateLimitBody() {
  return buildEnvelope({ 'rate-limit': ['too many mutating requests'] });
}

module.exports = { checkAndRecord, rateLimitBody };
