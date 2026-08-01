const {
  NotFoundError,
  ForbiddenError,
  ValidationError,
  ConflictError,
  UnauthorizedError,
} = require('./domainErrors');

// The single place HTTP status codes are decided. Every domain error raised
// by any service (base spec or delta) is translated here into the
// RealWorld error envelope.
function buildEnvelope(errors) {
  return { errors };
}

function mapError(err) {
  if (err instanceof NotFoundError) {
    return { status: 404, body: buildEnvelope({ [err.resource]: ['not found'] }) };
  }
  if (err instanceof ForbiddenError) {
    return { status: 403, body: buildEnvelope({ [err.resource]: ['forbidden'] }) };
  }
  if (err instanceof ValidationError) {
    return { status: 422, body: buildEnvelope(err.errors) };
  }
  if (err instanceof ConflictError) {
    return { status: 409, body: buildEnvelope(err.errors) };
  }
  if (err instanceof UnauthorizedError) {
    return { status: 401, body: buildEnvelope({ [err.key]: [err.message] }) };
  }
  return { status: 500, body: buildEnvelope({ server: ['internal error'] }) };
}

module.exports = { mapError, buildEnvelope };
