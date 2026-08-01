const { fieldError } = require('./errors');

// Required, non-blank string. Used for fields that reject '' and null/undefined.
function requireNonBlankString(value, field) {
  if (value === undefined || value === null || typeof value !== 'string' || value === '') {
    throw fieldError(422, field, "can't be blank");
  }
  return value;
}

// NIST 800-63B-ish policy for passwords: no composition rules, just a floor
// on length and explicit acceptance of long passphrases.
function validatePassword(value, field = 'password') {
  requireNonBlankString(value, field);
  if (value.length < 8) {
    throw fieldError(422, field, 'is too short (minimum is 8 characters)');
  }
  return value;
}

function parsePagination(searchParams, { defaultLimit = 20 } = {}) {
  let limit = defaultLimit;
  let offset = 0;
  if (searchParams.has('limit')) {
    const n = Number.parseInt(searchParams.get('limit'), 10);
    if (Number.isFinite(n) && n >= 1) limit = n;
  }
  if (searchParams.has('offset')) {
    const n = Number.parseInt(searchParams.get('offset'), 10);
    if (Number.isFinite(n) && n >= 0) offset = n;
  }
  return { limit, offset };
}

module.exports = { requireNonBlankString, validatePassword, parsePagination };
