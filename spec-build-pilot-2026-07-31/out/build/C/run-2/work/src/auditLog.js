// AuditLogComponent — owns AuditRecordData: one row per successful mutating
// request (actor, action, resourceType, resourceId, timestamp). HttpApi's
// route-and-dispatch invokes record() after a mutating request succeeds,
// independent of which domain component handled it (SPEC-DELTA.md D2).

const recordsByActor = new Map(); // actorId -> array, chronological (oldest first)

function record(actorId, action, resourceType, resourceId) {
  const list = recordsByActor.get(actorId) || [];
  list.push({ action, resourceType, resourceId, createdAt: new Date().toISOString() });
  recordsByActor.set(actorId, list);
}

function list(actorId, limit, offset) {
  const all = recordsByActor.get(actorId) || [];
  const newestFirst = all.slice().reverse();
  const page = newestFirst.slice(offset, offset + limit);
  return { audit: page, auditCount: all.length };
}

exports.record = record;
exports.list = list;
