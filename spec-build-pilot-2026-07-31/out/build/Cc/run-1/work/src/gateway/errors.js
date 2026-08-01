// Shared error vocabulary. API Gateway is the only place that turns these
// into the GenericErrorModel envelope; every other component just throws.

class ApiError extends Error {
  constructor(status, fields) {
    super(JSON.stringify(fields));
    this.status = status;
    this.fields = fields;
  }
}

class ValidationError extends ApiError {
  constructor(fields) {
    super(422, fields);
  }
}

class UnauthorizedError extends ApiError {
  constructor(fields) {
    super(401, fields);
  }
}

class ForbiddenError extends ApiError {
  constructor(resourceType) {
    super(403, { [resourceType]: ['forbidden'] });
  }
}

class NotFoundError extends ApiError {
  constructor(resourceType) {
    super(404, { [resourceType]: ['not found'] });
  }
}

class ConflictError extends ApiError {
  constructor(field, message) {
    super(409, { [field]: [message] });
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
