'use strict';

// Rate Limiter Store (D1, see handoff/DESIGN.md).
// The counting primitive behind Rate Limit Middleware: per-user sliding
// window of request timestamps, pruned lazily. Deliberately outside the
// relational Persistence Layer - ephemeral, high-write-volume, single
// process. This is the seam to swap in a shared cache (e.g. Redis) if the
// implementation ever runs multiple instances; nothing else in this file
// needs to change for that.

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;

const hits = new Map(); // userId -> array of timestamps (ms), oldest first

// Returns true if the request is allowed (and records it); false if the
// user has already made MAX_PER_WINDOW mutating requests in the last
// WINDOW_MS milliseconds (and does not record it).
function tryRecord(userId) {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  let timestamps = hits.get(userId);
  if (timestamps) {
    let firstValid = 0;
    while (firstValid < timestamps.length && timestamps[firstValid] <= cutoff) firstValid++;
    if (firstValid > 0) timestamps = timestamps.slice(firstValid);
  } else {
    timestamps = [];
  }

  if (timestamps.length >= MAX_PER_WINDOW) {
    hits.set(userId, timestamps);
    return false;
  }

  timestamps.push(now);
  hits.set(userId, timestamps);
  return true;
}

module.exports = { tryRecord };
