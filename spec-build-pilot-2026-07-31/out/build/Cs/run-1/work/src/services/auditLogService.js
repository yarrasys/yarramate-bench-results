// Audit Log Service (D2). Owns the append-only Audit Record store. Every
// other domain component triggers `record` after a successful mutation; this
// module never accepts a write from anywhere else. Exposes the caller's own
// records via GET /api/audit (listForUser).
// actor (username) -> Audit Record[], newest first (prepended on write).
const recordsByActor = new Map();

function record(actor, action, resourceType, resourceId) {
  const entry = {
    action,
    resourceType,
    resourceId: String(resourceId),
    createdAt: new Date().toISOString(),
  };
  if (!recordsByActor.has(actor)) recordsByActor.set(actor, []);
  recordsByActor.get(actor).unshift(entry);
}

function listForUser(actor, { limit, offset }) {
  const all = recordsByActor.get(actor) || [];
  const page = all.slice(offset, offset + limit);
  return { audit: page, auditCount: all.length };
}

module.exports = { record, listForUser };
