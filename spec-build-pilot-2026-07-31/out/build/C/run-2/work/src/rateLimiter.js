// RateLimiterMiddleware — owns RateLimitWindowData: a per-authenticated
// Member rolling count of mutating requests in the current 60-second
// window. HttpApi's route-and-dispatch invokes enforce() before dispatching
// a mutating request from an authenticated Member (SPEC-DELTA.md D1).

const { ApiError } = require('./errors');

const WINDOW_MS = 60 * 1000;
const LIMIT = 60;

const windowsByMember = new Map(); // memberId -> number[] of request timestamps (ms)

function enforce(memberId) {
  const now = Date.now();
  let timestamps = windowsByMember.get(memberId);
  if (!timestamps) {
    timestamps = [];
    windowsByMember.set(memberId, timestamps);
  }
  while (timestamps.length && now - timestamps[0] >= WINDOW_MS) timestamps.shift();

  if (timestamps.length >= LIMIT) {
    throw new ApiError(429, { 'rate-limit': ['too many mutating requests'] });
  }
  timestamps.push(now);
}

exports.enforce = enforce;
