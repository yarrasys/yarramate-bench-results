'use strict';

// Audit Log Service — appends one audit record after every successful
// mutating request (invoked by the API Gateway, never by a domain service
// directly) and answers GET /api/audit for the caller's own records. Owns
// the "Audit record" data object: written once, append-only.

const recordsByUser = new Map(); // userId -> array of records, newest first

function record(userId, action, resourceType, resourceId) {
  if (!recordsByUser.has(userId)) recordsByUser.set(userId, []);
  recordsByUser.get(userId).unshift({ action, resourceType, resourceId, createdAt: new Date() });
}

function list(userId, limit = 20, offset = 0) {
  const all = recordsByUser.get(userId) || [];
  const page = all.slice(offset, offset + limit);
  return {
    audit: page.map((r) => ({
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      createdAt: r.createdAt.toISOString(),
    })),
    auditCount: all.length,
  };
}

module.exports = { record, list };
