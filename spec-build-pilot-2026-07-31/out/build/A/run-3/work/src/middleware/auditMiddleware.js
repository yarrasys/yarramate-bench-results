'use strict';

// Audit Middleware (D2, see handoff/DESIGN.md).
// Wraps handler invocation; runs after the handler, not before, so failures
// are never recorded. Routes declare static (action, resourceType,
// resourceIdOf) metadata (see src/routes.js); this middleware is otherwise
// ignorant of domain logic - it only sees the resolved user id, that
// metadata, and the handler's own result.

const auditLogService = require('../services/auditLogService');

// Called only after `route.handler` has resolved without throwing.
function recordIfApplicable(route, userId, params, responseBody) {
  if (!route.audit || userId == null) return;
  const resourceId = route.audit.resourceIdOf(params, responseBody);
  auditLogService.append({
    userId,
    action: route.audit.action,
    resourceType: route.audit.resourceType,
    resourceId,
  });
}

module.exports = { recordIfApplicable };
