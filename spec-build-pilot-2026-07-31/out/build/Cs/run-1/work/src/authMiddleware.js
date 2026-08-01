// Auth Middleware. Validates the "Authorization: Token <jwt>" header and
// resolves the current user, rejecting missing/invalid tokens on endpoints
// that require auth. Runs before Rate Limiter and before any domain service.
const { fieldError } = require('./errors');
const jwt = require('./jwt');
const identityService = require('./services/identityService');

const HEADER_RE = /^Token\s+(.+)$/i;

function resolveUser(req) {
  const header = req.headers['authorization'];
  if (!header) return { user: null, tokenPresent: false };
  const match = HEADER_RE.exec(header.trim());
  if (!match) return { user: null, tokenPresent: true };
  const payload = jwt.verify(match[1]);
  if (!payload) return { user: null, tokenPresent: true };
  const user = identityService.getById(payload.uid);
  return { user: user || null, tokenPresent: true };
}

// For endpoints where auth is optional: never throws, returns user or null.
function authenticateOptional(req) {
  return resolveUser(req).user;
}

// For endpoints where auth is required: throws 401 on missing/invalid token.
function authenticateRequest(req) {
  const { user, tokenPresent } = resolveUser(req);
  if (!tokenPresent) throw fieldError(401, 'token', 'is missing');
  if (!user) throw fieldError(401, 'token', 'is invalid');
  return user;
}

module.exports = { authenticateOptional, authenticateRequest };
