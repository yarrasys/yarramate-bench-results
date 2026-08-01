'use strict';

// Auth Middleware (see handoff/DESIGN.md).
// Extracts and verifies the `Authorization: Token <jwt>` header, resolves
// it to a user id, and attaches it to request context. Lets unauthenticated
// requests through for public endpoints. No other component parses or
// validates the token.

const authService = require('../services/authService');
const { Errors } = require('../errors');

const TOKEN_PREFIX = 'Token ';

function resolveUserId(req, authMode) {
  const header = req.headers['authorization'];
  const provided = typeof header === 'string' && header.startsWith(TOKEN_PREFIX);

  if (!provided) {
    if (authMode === 'required') throw Errors.unauthorized('is missing');
    return null;
  }

  const token = header.slice(TOKEN_PREFIX.length).trim();
  const userId = authService.verifyToken(token);

  if (userId == null) {
    if (authMode === 'required') throw Errors.unauthorized('is invalid');
    return null;
  }

  return userId;
}

module.exports = { resolveUserId };
