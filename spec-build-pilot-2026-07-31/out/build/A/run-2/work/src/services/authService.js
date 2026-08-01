const userRepo = require('../persistence/userRepo');
const { hashPassword, verifyPassword } = require('../util/passwords');
const jwt = require('../util/jwt');
const { isBlank } = require('../util/validate');
const { ValidationError, ConflictError, UnauthorizedError } = require('../errors/domainErrors');

// Auth Service: registration, login, password hashing/verification, JWT
// issuance. The only component that reads or writes password hashes.

const MIN_PASSWORD_LENGTH = 8;

function validatePasswordStrength(password, errors) {
  if (isBlank(password)) {
    errors.password = ["can't be blank"];
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = [`is too short (minimum is ${MIN_PASSWORD_LENGTH} characters)`];
  }
}

function issueToken(user) {
  return jwt.sign({ sub: user.id, iat: Math.floor(Date.now() / 1000) });
}

function register({ username, email, password }) {
  const errors = {};
  if (isBlank(username)) errors.username = ["can't be blank"];
  if (isBlank(email)) errors.email = ["can't be blank"];
  validatePasswordStrength(password, errors);
  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  if (userRepo.findByUsername(username)) {
    throw new ConflictError({ username: ['has already been taken'] });
  }
  if (userRepo.findByEmail(email)) {
    throw new ConflictError({ email: ['has already been taken'] });
  }

  const passwordHash = hashPassword(password);
  const user = userRepo.create({ username, email, passwordHash });
  return { user, token: issueToken(user) };
}

function login({ email, password }) {
  const errors = {};
  if (isBlank(email)) errors.email = ["can't be blank"];
  if (isBlank(password)) errors.password = ["can't be blank"];
  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  const user = userRepo.findByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new UnauthorizedError('credentials', 'invalid');
  }
  return { user, token: issueToken(user) };
}

function resolveUserId(token) {
  const payload = jwt.verify(token);
  if (!payload || typeof payload.sub !== 'number') return null;
  const user = userRepo.findById(payload.sub);
  return user ? user.id : null;
}

function findByUsername(username) {
  return userRepo.findByUsername(username);
}

function findByEmail(email) {
  return userRepo.findByEmail(email);
}

function findById(id) {
  return userRepo.findById(id);
}

function setPassword(userId, plainPassword) {
  const passwordHash = hashPassword(plainPassword);
  return userRepo.updateFields(userId, { passwordHash });
}

module.exports = {
  register,
  login,
  resolveUserId,
  issueToken,
  findByUsername,
  findByEmail,
  findById,
  setPassword,
  validatePasswordStrength,
};
