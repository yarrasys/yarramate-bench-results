'use strict';

const crypto = require('node:crypto');

function uuid() {
  return crypto.randomUUID();
}

// A monotonic counter, independent of wall-clock time, used to break ties
// when several mutations land within the same millisecond (audit records,
// revisions) so "newest first" stays well defined.
function makeSequence() {
  let n = 0;
  return () => ++n;
}

function makeIdCounter(start = 1) {
  let n = start - 1;
  return () => ++n;
}

module.exports = { uuid, makeSequence, makeIdCounter };
