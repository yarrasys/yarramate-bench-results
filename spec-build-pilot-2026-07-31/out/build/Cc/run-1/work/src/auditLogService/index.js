// Audit Log Service (D2). Owns the append-only Audit Record store. Every
// other domain component triggers it (Record Audit Entry) after a
// successful mutation; it never accepts a write except through that
// trigger. Exposes the caller's own records via GET /api/audit (Audit Log).
const records = [];

function record(actorId, action, resourceType, resourceId) {
  records.push({
    actor: actorId,
    action,
    resourceType,
    resourceId,
    createdAt: new Date().toISOString(),
  });
}

function listForUser(actorId, limit, offset) {
  const mine = [];
  for (let i = records.length - 1; i >= 0; i--) {
    if (records[i].actor === actorId) mine.push(records[i]);
  }
  const page = mine.slice(offset, offset + limit).map((r) => ({
    action: r.action,
    resourceType: r.resourceType,
    resourceId: r.resourceId,
    createdAt: r.createdAt,
  }));
  return { audit: page, auditCount: mine.length };
}

module.exports = { record, listForUser };
