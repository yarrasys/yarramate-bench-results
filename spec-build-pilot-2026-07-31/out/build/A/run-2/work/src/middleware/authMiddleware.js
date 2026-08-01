const authService = require('../services/authService');

// Auth Middleware: extracts and verifies the Authorization: Token header,
// resolves it to a user id, and attaches it to the request context. Does
// not decide whether a route requires auth -- routes declare that.

function resolve(headers) {
  const header = headers['authorization'];
  if (!header) return { userId: null };

  const match = /^Token\s+(.+)$/i.exec(header.trim());
  if (!match) return { userId: null };

  const token = match[1].trim();
  const userId = authService.resolveUserId(token);
  return { userId, token };
}

module.exports = { resolve };
