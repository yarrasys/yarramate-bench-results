'use strict';

// Rate Limiter (D1): cross-cutting middleware enforcing per-user mutation
// limits. Owns its own counters, kept out of the relational Database since
// they are high-write, short-lived, and never queried by anything but this
// middleware (see DESIGN.md "Cross-cutting concerns"). Exposes a single
// `allow(userId) -> bool` so the backing store is swappable; here it's an
// in-memory structure, which is sufficient for a single-process deployment.
//
// Node's single-threaded event loop makes this check-then-record sequence
// atomic per call as long as nothing awaits between the read and the write -
// it doesn't, so two "concurrent" requests from the same user can't both
// observe 59 and both proceed to 61.

const WINDOW_MS = 60 * 1000;
const MAX_MUTATIONS = 60;

const windows = new Map(); // userId -> timestamps[]

function allow(userId) {
  const now = Date.now();
  const timestamps = (windows.get(userId) || []).filter((ts) => now - ts < WINDOW_MS);

  if (timestamps.length >= MAX_MUTATIONS) {
    windows.set(userId, timestamps);
    return false;
  }

  timestamps.push(now);
  windows.set(userId, timestamps);
  return true;
}

module.exports = { allow };
