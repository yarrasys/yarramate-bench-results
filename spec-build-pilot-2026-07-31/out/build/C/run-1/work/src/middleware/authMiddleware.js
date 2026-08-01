'use strict';

// Auth Middleware — validates the "Authorization: Token <jwt>" header
// and resolves the current user, rejecting missing/invalid tokens on
// endpoints that require auth. Runs before Rate Limiter and before any
// domain service.

const identityService = require('../services/identityService');
const { unauthorized } = require('../lib/apiError');

function extractToken(headerValue) {
  if (!headerValue) return null;
  const match = /^Token\s+(.+)$/i.exec(headerValue.trim());
  return match ? match[1] : null;
}

// Authenticate Request — resolves req.user for any endpoint. On failure
// for a required-auth endpoint, short-circuits with 401 before Rate
// Limiter or any domain service runs. For an optional-auth endpoint, a
// missing or unresolvable token simply leaves the caller anonymous.
function authenticateRequest(headerValue, required) {
  const token = extractToken(headerValue);
  const user = token ? identityService.resolveToken(token) : null;

  if (required && !user) {
    throw unauthorized('token', 'is missing');
  }
  return user;
}

module.exports = { authenticateRequest };
