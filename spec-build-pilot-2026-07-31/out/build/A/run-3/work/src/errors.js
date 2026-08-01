'use strict';

// Error Envelope Formatter (see handoff/DESIGN.md).
// Every domain/cross-cutting error is one of these typed errors, each of
// which already knows its HTTP status and its `{ errors: { key: [msg] } }`
// shape. The router's dispatch loop is the only place that catches these
// and turns them into a response - no other component writes envelope JSON.

class AppError extends Error {
  constructor(status, errors) {
    super(JSON.stringify(errors));
    this.status = status;
    this.errors = errors;
  }
}

function fieldError(status, field, message) {
  return new AppError(status, { [field]: [message] });
}

const Errors = {
  unauthorized(message = 'is missing') {
    return fieldError(401, 'token', message);
  },
  invalidCredentials() {
    return fieldError(401, 'credentials', 'invalid');
  },
  validation(field, message) {
    return fieldError(422, field, message);
  },
  conflict(field, message) {
    return fieldError(409, field, message);
  },
  notFound(resource) {
    return fieldError(404, resource, 'not found');
  },
  forbidden(resource) {
    return fieldError(403, resource, 'forbidden');
  },
  rateLimit() {
    return fieldError(429, 'rate-limit', 'too many mutating requests');
  },
};

module.exports = { AppError, Errors };
