const auditRepo = require('../persistence/auditRepo');

// Audit Log Service (D2): the only writer and reader of the AuditRecord
// store. The read path (own records only) is enforced here, not at the
// router, and not by filtering after a full-table read.

function record({ actorId, action, resourceType, resourceId }) {
  auditRepo.add({ actorId, action, resourceType, resourceId });
}

function listForActor(actorId, { limit = 20, offset = 0 } = {}) {
  const all = auditRepo.listByActor(actorId);
  const page = all.slice(offset, offset + limit);
  return {
    audit: page.map((r) => ({
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      createdAt: r.createdAt,
    })),
    auditCount: all.length,
  };
}

module.exports = { record, listForActor };
