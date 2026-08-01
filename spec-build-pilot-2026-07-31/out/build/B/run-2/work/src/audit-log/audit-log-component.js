// AuditLogComponent — cross-cutting recorder that HttpApi's route-and-dispatch
// invokes after a successful mutating request, independent of which domain
// component handled it. Also serves the caller-scoped GET /api/audit read
// (SPEC-DELTA D2).

// AuditRecordData: one row per successful mutating request.
const records = [];
let nextSeq = 1;

function nowISO() {
  return new Date().toISOString();
}

function recordMutation(actorId, { action, resourceType, resourceId }) {
  records.push({
    seq: nextSeq++,
    actorId,
    action,
    resourceType,
    resourceId,
    createdAt: nowISO(),
  });
}

function toAuditJSON(record) {
  return {
    action: record.action,
    resourceType: record.resourceType,
    resourceId: record.resourceId,
    createdAt: record.createdAt,
  };
}

function listOwnAuditRecords(actorId, { limit, offset }) {
  const mine = records.filter((r) => r.actorId === actorId).sort((a, b) => b.seq - a.seq);
  const page = mine.slice(offset, offset + limit);
  return {
    audit: page.map(toAuditJSON),
    auditCount: mine.length,
  };
}

module.exports = { recordMutation, listOwnAuditRecords };
