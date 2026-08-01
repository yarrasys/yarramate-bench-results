// Auth Service — owns user registration, login, credential verification,
// JWT issuance, and current-user get/update. Owns the "User account" data
// object; no other component writes it.
const crypto = require('crypto');
const jwt = require('./jwt');
const {
  ValidationError,
  ConflictError,
  UnauthorizedError,
} = require('../lib/errors');

let nextId = 1;
const usersById = new Map();

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(candidate, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function findByUsername(username) {
  for (const user of usersById.values()) {
    if (user.username === username) return user;
  }
  return null;
}

function findByEmail(email) {
  for (const user of usersById.values()) {
    if (user.email === email) return user;
  }
  return null;
}

function validatePasswordValue(password) {
  // NIST 800-63B section 5.1.1.2: minimum 8 chars, accept at least 64.
  if (password.length < 8) {
    throw new ValidationError({ password: ['is too short (minimum is 8 characters)'] });
  }
}

function issueToken(user) {
  return jwt.sign({ sub: user.id });
}

function toUserResponse(user) {
  return {
    email: user.email,
    token: issueToken(user),
    username: user.username,
    bio: user.bio,
    image: user.image,
  };
}

function register({ username, email, password }) {
  const errors = {};
  if (isBlank(username)) errors.username = ["can't be blank"];
  if (isBlank(email)) errors.email = ["can't be blank"];
  if (isBlank(password)) errors.password = ["can't be blank"];
  if (Object.keys(errors).length) throw new ValidationError(errors);

  if (findByUsername(username)) {
    throw new ConflictError({ username: ['has already been taken'] });
  }
  if (findByEmail(email)) {
    throw new ConflictError({ email: ['has already been taken'] });
  }
  validatePasswordValue(password);

  const user = {
    id: nextId++,
    username,
    email,
    passwordHash: hashPassword(password),
    bio: null,
    image: null,
  };
  usersById.set(user.id, user);
  return toUserResponse(user);
}

function login({ email, password }) {
  const errors = {};
  if (isBlank(email)) errors.email = ["can't be blank"];
  if (isBlank(password)) errors.password = ["can't be blank"];
  if (Object.keys(errors).length) throw new ValidationError(errors);

  const user = findByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new UnauthorizedError('credentials', 'invalid');
  }
  return toUserResponse(user);
}

function getById(id) {
  return usersById.get(id) || null;
}

function getCurrentUser(userId) {
  const user = getById(userId);
  if (!user) throw new UnauthorizedError();
  return toUserResponse(user);
}

function normalizeNullable(value) {
  if (value === '') return null;
  return value;
}

function updateCurrentUser(userId, patch) {
  const user = getById(userId);
  if (!user) throw new UnauthorizedError();

  const errors = {};
  if (Object.prototype.hasOwnProperty.call(patch, 'username')) {
    if (isBlank(patch.username)) errors.username = ["can't be blank"];
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'email')) {
    if (isBlank(patch.email)) errors.email = ["can't be blank"];
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'password')) {
    if (isBlank(patch.password)) errors.password = ["can't be blank"];
    else if (patch.password.length < 8) {
      errors.password = ['is too short (minimum is 8 characters)'];
    }
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);

  if (Object.prototype.hasOwnProperty.call(patch, 'username') && patch.username !== user.username) {
    if (findByUsername(patch.username)) {
      throw new ConflictError({ username: ['has already been taken'] });
    }
    user.username = patch.username;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'email') && patch.email !== user.email) {
    if (findByEmail(patch.email)) {
      throw new ConflictError({ email: ['has already been taken'] });
    }
    user.email = patch.email;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'bio')) {
    user.bio = normalizeNullable(patch.bio);
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'image')) {
    user.image = normalizeNullable(patch.image);
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'password')) {
    user.passwordHash = hashPassword(patch.password);
  }

  return toUserResponse(user);
}

function publicProfile(user) {
  return { username: user.username, bio: user.bio, image: user.image };
}

module.exports = {
  register,
  login,
  getById,
  getCurrentUser,
  updateCurrentUser,
  findByUsername,
  publicProfile,
  verifyToken: jwt.verify,
};
