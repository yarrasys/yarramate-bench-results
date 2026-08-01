'use strict';

// Standard Conduit error envelope: { "errors": { "<key>": ["<message>", ...] } }
class ApiError extends Error {
  constructor(status, errors) {
    super(`ApiError ${status}: ${JSON.stringify(errors)}`);
    this.status = status;
    this.errors = errors;
  }
}

function fail(status, key, message) {
  throw new ApiError(status, { [key]: [message] });
}

module.exports = { ApiError, fail };
