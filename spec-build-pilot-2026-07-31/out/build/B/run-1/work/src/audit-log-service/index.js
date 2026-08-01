'use strict';

// Audit Log Service (D2). Owns the append-only "Audit Record" store.
// Every other domain component calls recordAuditEntry() after a successful
// mutation; nothing else writes to this store.
const recordsByActor = new Map();
let sequence = 0;

function recordAuditEntry(actorId, action, resourceType, resourceId) {
  const record = {
    seq: sequence++,
    action,
    resourceType,
    resourceId: String(resourceId),
    createdAt: new Date().toISOString(),
  };
  const list = recordsByActor.get(actorId) || [];
  list.push(record);
  recordsByActor.set(actorId, list);
}

function getAuditLog(actorId, { limit = 20, offset = 0 } = {}) {
  const all = (recordsByActor.get(actorId) || []).slice().sort((a, b) => b.seq - a.seq);
  const page = all.slice(offset, offset + limit).map(({ action, resourceType, resourceId, createdAt }) => ({
    action,
    resourceType,
    resourceId,
    createdAt,
  }));
  return { audit: page, auditCount: all.length };
}

module.exports = { recordAuditEntry, getAuditLog };
