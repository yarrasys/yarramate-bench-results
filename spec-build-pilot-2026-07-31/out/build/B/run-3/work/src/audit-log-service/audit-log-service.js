// Audit Log Service (SPEC-DELTA D2) — appends one audit record after every
// successful mutating request and answers GET /api/audit for the caller's
// own records. Never invoked for failed or unauthenticated requests. Owns
// "Audit record": written once, append-only.
const recordsByUser = new Map();

function record(actorId, action, resourceType, resourceId) {
  const list = recordsByUser.get(actorId) || [];
  list.unshift({
    action,
    resourceType,
    resourceId: String(resourceId),
    createdAt: new Date().toISOString(),
  });
  recordsByUser.set(actorId, list);
}

function list(actorId, { limit = 20, offset = 0 } = {}) {
  const all = recordsByUser.get(actorId) || [];
  return {
    audit: all.slice(offset, offset + limit),
    auditCount: all.length,
  };
}

module.exports = { record, list };
