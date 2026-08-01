'use strict';

// Audit Log Service (D2) — owns the append-only audit record store.
// Every other domain component triggers it after a successful mutation;
// it never accepts a write except through that trigger. Exposes the
// caller's own records via GET /api/audit.

const { makeSequence } = require('../lib/ids');

const nextSeq = makeSequence();

// Audit Record store, append-only.
const records = [];

function record(actorId, action, resourceType, resourceId) {
  records.push({
    actorId,
    action,
    resourceType,
    resourceId,
    createdAt: new Date().toISOString(),
    seq: nextSeq(),
  });
}

function list(actorId, { limit = 20, offset = 0 } = {}) {
  const mine = records.filter((r) => r.actorId === actorId).sort((a, b) => b.seq - a.seq);
  const page = mine.slice(offset, offset + limit);
  return {
    audit: page.map(({ action, resourceType, resourceId, createdAt }) => ({
      action,
      resourceType,
      resourceId,
      createdAt,
    })),
    auditCount: mine.length,
  };
}

module.exports = { record, list };
