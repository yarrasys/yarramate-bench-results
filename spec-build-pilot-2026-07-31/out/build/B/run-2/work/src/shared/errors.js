class ApiError extends Error {
  constructor(status, errors) {
    super('ApiError');
    this.status = status;
    this.errors = errors;
  }
}

function fieldError(status, field, message) {
  return new ApiError(status, { [field]: [message] });
}

function blank(status, field) {
  return fieldError(status, field, "can't be blank");
}

function notFound(resourceType) {
  return fieldError(404, resourceType, 'not found');
}

function forbidden(resourceType) {
  return fieldError(403, resourceType, 'forbidden');
}

function unauthorized(message) {
  return fieldError(401, 'token', message);
}

module.exports = { ApiError, fieldError, blank, notFound, forbidden, unauthorized };
