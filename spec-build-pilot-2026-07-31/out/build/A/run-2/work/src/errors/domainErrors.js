class NotFoundError extends Error {
  constructor(resource) {
    super(`${resource} not found`);
    this.name = 'NotFoundError';
    this.resource = resource;
  }
}

class ForbiddenError extends Error {
  constructor(resource) {
    super(`${resource} forbidden`);
    this.name = 'ForbiddenError';
    this.resource = resource;
  }
}

class ValidationError extends Error {
  constructor(errors) {
    super('validation failed');
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

class ConflictError extends Error {
  constructor(errors) {
    super('conflict');
    this.name = 'ConflictError';
    this.errors = errors;
  }
}

class UnauthorizedError extends Error {
  constructor(key, message) {
    super(message);
    this.name = 'UnauthorizedError';
    this.key = key;
  }
}

module.exports = {
  NotFoundError,
  ForbiddenError,
  ValidationError,
  ConflictError,
  UnauthorizedError,
};
