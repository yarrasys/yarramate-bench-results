'use strict';

const { ApiError } = require('../api-gateway/errors');
const identityService = require('../identity-service');

// Auth Middleware: validates the "Authorization: Token <jwt>" header and
// resolves the current user. Rejects missing/invalid tokens on endpoints
// that require auth; on optional-auth endpoints an unresolved token just
// means an anonymous caller. Runs before Rate Limiter and before any domain
// service.
function authenticateRequest(req, required) {
  const header = req.headers['authorization'];

  if (!header) {
    if (required) throw new ApiError(401, { token: ['is missing'] });
    return null;
  }

  const match = /^Token\s+(.+)$/.exec(header.trim());
  if (!match) {
    if (required) throw new ApiError(401, { token: ['is missing'] });
    return null;
  }

  const payload = identityService.verifyToken(match[1].trim());
  const user = payload && identityService.getById(payload.id);

  if (!user) {
    if (required) throw new ApiError(401, { token: ['is invalid'] });
    return null;
  }

  return user;
}

module.exports = { authenticateRequest };
