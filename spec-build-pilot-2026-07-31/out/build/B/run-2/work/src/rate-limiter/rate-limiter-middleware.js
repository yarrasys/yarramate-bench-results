// RateLimiterMiddleware — cross-cutting gate that HttpApi's route-and-dispatch
// invokes before dispatching a mutating request from an authenticated Member,
// independent of which domain component ultimately handles it (SPEC-DELTA D1).
const { fieldError } = require('../shared/errors');

const WINDOW_MS = 60 * 1000;
const LIMIT = 60;

// RateLimitWindowData: per-member rolling timestamps of mutating requests.
const timestampsByMember = new Map();

function enforceMutationRateLimit(memberId) {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const existing = timestampsByMember.get(memberId) || [];
  const inWindow = existing.filter((t) => t > cutoff);

  if (inWindow.length >= LIMIT) {
    timestampsByMember.set(memberId, inWindow);
    throw fieldError(429, 'rate-limit', 'too many mutating requests');
  }

  inWindow.push(now);
  timestampsByMember.set(memberId, inWindow);
}

module.exports = { enforceMutationRateLimit };
