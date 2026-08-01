'use strict';

// Audit Recorder (D2): cross-cutting component that appends one audit
// record after each successful mutating request, per D2's fixed action
// table. The (action, resourceType, resourceId) mapping isn't recoverable
// from method + path alone, so each mutating route handler calls this
// explicitly right after its service call succeeds - the mapping lives at
// the call site, next to the route it describes (see DESIGN.md D2).

const auditService = require('../services/auditService');

function record(actorUser, action, resourceType, resourceId) {
  if (!actorUser) return; // unauthenticated mutations are never recorded
  auditService.record(actorUser.id, action, resourceType, resourceId);
}

module.exports = { record };
