'use strict';

// Audit Service (D2): owns the audit log store and the paginated,
// caller-scoped read path exposed at GET /api/audit. Written only by the
// Audit Recorder, never directly by domain services.

const auditRepository = require('../repositories/auditRepository');

function record(userId, action, resourceType, resourceId) {
  auditRepository.append({ userId, action, resourceType, resourceId: String(resourceId) });
}

function listForCaller(userId, { limit, offset }) {
  const { rows, total } = auditRepository.listForUser(userId, { limit, offset });
  return {
    audit: rows.map((r) => ({
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      createdAt: r.createdAt,
    })),
    auditCount: total,
  };
}

module.exports = { record, listForCaller };
