const { store, nextId } = require('./db');

// Backing repository for AuditRecord (D2). Owned exclusively by Audit Log
// Service; insert-only, indexed conceptually on (actorId, createdAt desc).

function add({ actorId, action, resourceType, resourceId }) {
  const record = {
    id: nextId('audit'),
    actorId,
    action,
    resourceType,
    resourceId,
    createdAt: new Date().toISOString(),
  };
  store.auditRecords.push(record);
  return record;
}

function listByActor(actorId) {
  // Stored oldest-first; return newest-first without mutating storage order.
  const all = store.auditRecords.filter((r) => r.actorId === actorId);
  all.reverse();
  return all;
}

module.exports = { add, listByActor };
