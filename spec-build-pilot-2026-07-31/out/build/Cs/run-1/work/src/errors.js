// Shared error type. Domain services/functions throw these; the API Gateway
// is the only place that turns them into the GenericErrorModel envelope.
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

module.exports = { ApiError, fieldError };
