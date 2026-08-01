// Auth Middleware: validates the "Authorization: Token <jwt>" header and
// resolves the current user, rejecting missing/invalid tokens on endpoints
// that require auth. Runs before Rate Limiter and before any domain
// service (wired by the API Gateway's router).
const identityService = require('../identityService');
const { UnauthorizedError } = require('../gateway/errors');

function extractToken(headerValue) {
  if (!headerValue) return null;
  const match = /^Token\s+(.+)$/i.exec(headerValue.trim());
  return match ? match[1].trim() : null;
}

// authRequirement: 'required' | 'optional' | 'none'
function authenticate(headerValue, authRequirement) {
  if (authRequirement === 'none') return null;

  const token = extractToken(headerValue);

  if (!token) {
    if (authRequirement === 'required') {
      throw new UnauthorizedError({ token: ['is missing'] });
    }
    return null;
  }

  const user = identityService.verifyToken(token);
  if (!user) {
    if (authRequirement === 'required') {
      throw new UnauthorizedError({ token: ['is invalid'] });
    }
    return null;
  }
  return user;
}

module.exports = { authenticate };
