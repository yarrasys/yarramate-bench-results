const AUDIT_TABLE = require('./auditTable');
const auditLogService = require('../services/auditLogService');

// Audit Interceptor (D2): cross-cutting hook invoked by the router after a
// handler returns a successful mutation response. Maps the route + outcome
// to an audit call via the fixed action table; the only caller of Audit
// Log Service's write path. Services stay ignorant of being audited.

function maybeRecord({ routeName, params, actorId, status, body }) {
  if (status < 200 || status >= 300) return;
  if (actorId == null) return;

  const descriptor = AUDIT_TABLE[routeName];
  if (!descriptor) return;

  const resourceId = descriptor.resourceIdFrom(params, body);
  auditLogService.record({
    actorId,
    action: descriptor.action,
    resourceType: descriptor.resourceType,
    resourceId,
  });
}

module.exports = { maybeRecord };
