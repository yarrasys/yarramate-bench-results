'use strict';

// Owned by API Gateway: the single shape every 4xx/5xx response renders through
// (the GenericErrorModel envelope: { "errors": { field: [msg, ...] } }).
class ApiError extends Error {
  constructor(status, errors) {
    super('ApiError');
    this.status = status;
    this.errors = errors;
  }
}

module.exports = { ApiError };
