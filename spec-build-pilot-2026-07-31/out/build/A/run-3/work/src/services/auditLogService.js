'use strict';

// Audit Log Service (D2, see handoff/DESIGN.md and spec/SPEC-DELTA.md).
// Owns `audit_log`. Appended to only by Audit Middleware, after a mutating
// handler has already succeeded; serves its own read endpoint scoped to the
// caller.

const persistence = require('../persistence');

function append({ userId, action, resourceType, resourceId }) {
  persistence.auditLog.append({ userId, action, resourceType, resourceId: String(resourceId) });
}

function listForUser(userId, { limit = 20, offset = 0 } = {}) {
  const { total, page } = persistence.auditLog.listForUser(userId, { limit, offset });
  return {
    audit: page.map((r) => ({
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      createdAt: r.createdAt,
    })),
    auditCount: total,
  };
}

module.exports = { append, listForUser };
