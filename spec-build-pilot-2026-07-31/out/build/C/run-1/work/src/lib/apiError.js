'use strict';

// The single shape every domain function throws on failure. The API
// Gateway is the only place that renders this into the GenericErrorModel
// envelope on the wire.
class ApiError extends Error {
  constructor(status, errors) {
    super(JSON.stringify(errors));
    this.status = status;
    this.errors = errors;
  }
}

function unauthorized(field = 'token', message = 'is missing') {
  return new ApiError(401, { [field]: [message] });
}

function forbidden(resourceType) {
  return new ApiError(403, { [resourceType]: ['forbidden'] });
}

function notFound(resourceType) {
  return new ApiError(404, { [resourceType]: ['not found'] });
}

function conflict(field, message = 'has already been taken') {
  return new ApiError(409, { [field]: [message] });
}

function unprocessable(fieldErrors) {
  return new ApiError(422, fieldErrors);
}

function rateLimited() {
  return new ApiError(429, { 'rate-limit': ['too many mutating requests'] });
}

module.exports = {
  ApiError,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  unprocessable,
  rateLimited,
};
