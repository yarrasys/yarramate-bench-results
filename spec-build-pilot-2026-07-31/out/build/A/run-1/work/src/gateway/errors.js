'use strict';

// Domain errors thrown by services and translated by the HTTP Gateway into
// the standard `{ "errors": { field: [messages] } }` envelope.

class AppError extends Error {
  constructor(status, errors) {
    super('AppError');
    this.status = status;
    this.errors = errors;
  }
}

const validationError = (errors) => new AppError(422, errors);
const conflictError = (errors) => new AppError(409, errors);
const unauthorizedError = (errors) => new AppError(401, errors);
const forbiddenError = (errors) => new AppError(403, errors);
const notFoundError = (errors) => new AppError(404, errors);
const rateLimitError = () =>
  new AppError(429, { 'rate-limit': ['too many mutating requests'] });

module.exports = {
  AppError,
  validationError,
  conflictError,
  unauthorizedError,
  forbiddenError,
  notFoundError,
  rateLimitError,
};
