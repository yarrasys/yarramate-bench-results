// Shared error vocabulary. Every domain service throws one of these so the
// API Gateway can map failures to the RealWorld error envelope without
// knowing anything about the failure's origin.

class ApiError extends Error {
  constructor(status, errors) {
    super('ApiError');
    this.status = status;
    this.errors = errors;
  }
}

class ValidationError extends ApiError {
  constructor(errors) {
    super(422, errors);
  }
}

class UnauthorizedError extends ApiError {
  constructor(field = 'token', message = 'is missing') {
    super(401, { [field]: [message] });
  }
}

class ForbiddenError extends ApiError {
  constructor(resource) {
    super(403, { [resource]: ['forbidden'] });
  }
}

class NotFoundError extends ApiError {
  constructor(resource) {
    super(404, { [resource]: ['not found'] });
  }
}

class ConflictError extends ApiError {
  constructor(errors) {
    super(409, errors);
  }
}

class RateLimitError extends ApiError {
  constructor() {
    super(429, { 'rate-limit': ['too many mutating requests'] });
  }
}

module.exports = {
  ApiError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitError,
};
