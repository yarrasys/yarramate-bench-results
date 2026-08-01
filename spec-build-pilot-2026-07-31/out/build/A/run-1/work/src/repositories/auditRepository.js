'use strict';

// Persistence Layer for audit_log. Owned exclusively by Audit Service,
// written only by the Audit Recorder. Append-only - never pruned, even when
// the resource it references is later deleted.

const db = require('../db');

function append({ userId, action, resourceType, resourceId }) {
  const id = ++db.seq.audit;
  const row = { id, userId, action, resourceType, resourceId, createdAt: new Date().toISOString() };
  db.auditLog.push(row);
  return row;
}

function listForUser(userId, { limit, offset }) {
  const rows = db.auditLog.filter((r) => r.userId === userId).sort((a, b) => b.id - a.id);
  return { rows: rows.slice(offset, offset + limit), total: rows.length };
}

module.exports = { append, listForUser };
