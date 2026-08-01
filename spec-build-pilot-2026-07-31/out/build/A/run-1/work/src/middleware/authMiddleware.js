'use strict';

// Auth Middleware: reads the `Authorization: Token <jwt>` header on
// protected routes, verifies and decodes the JWT, resolves it to a user id,
// and attaches the authenticated identity to the request context; emits 401
// when the header is missing, malformed, or the token doesn't verify.

const jwt = require('../util/jwt');
const userRepository = require('../repositories/userRepository');
const { unauthorizedError } = require('../gateway/errors');

const TOKEN_PREFIX = /^Token\s+/i;

function extractToken(headerValue) {
  if (!headerValue || !TOKEN_PREFIX.test(headerValue)) return null;
  return headerValue.replace(TOKEN_PREFIX, '').trim();
}

// authMode: 'required' | 'optional' | 'none'
function resolve(req, authMode) {
  const header = req.headers['authorization'];
  const token = extractToken(header);

  if (!token) {
    if (authMode === 'required') throw unauthorizedError({ token: ['is missing'] });
    return null;
  }

  const payload = jwt.verify(token);
  const user = payload && payload.sub ? userRepository.findById(payload.sub) : null;

  if (!user) {
    if (authMode === 'required') throw unauthorizedError({ token: ['is invalid'] });
    return null;
  }

  return user;
}

module.exports = { resolve };
