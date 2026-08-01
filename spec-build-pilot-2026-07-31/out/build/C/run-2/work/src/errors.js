// Shared error envelope helper used by every component.

class ApiError extends Error {
  constructor(status, errors) {
    super('ApiError');
    this.status = status;
    this.errors = errors; // { field: [messages] }
  }
}

function fieldError(status, field, message) {
  return new ApiError(status, { [field]: [message] });
}

exports.ApiError = ApiError;
exports.fieldError = fieldError;
