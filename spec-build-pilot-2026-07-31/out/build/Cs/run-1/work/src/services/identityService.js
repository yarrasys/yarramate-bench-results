// Identity Service. Owns the User Account record: registration, login, and
// the current user's own account (get/update). Update Current User is the
// one mutation this component performs, and it audits itself since it is
// the sole owner of that write.
const crypto = require('crypto');
const { fieldError } = require('../errors');
const { requireNonBlankString, validatePassword } = require('../validate');
const jwt = require('../jwt');
const auditLogService = require('./auditLogService');

let nextId = 1;
const usersById = new Map();
const idByUsername = new Map();
const idByEmail = new Map();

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

function issueToken(user) {
  return jwt.sign({ uid: user.id });
}

function toUserDTO(user) {
  return {
    username: user.username,
    email: user.email,
    bio: user.bio,
    image: user.image,
    token: issueToken(user),
  };
}

function getById(id) {
  return usersById.get(id);
}

function getByUsername(username) {
  const id = idByUsername.get(username);
  return id === undefined ? undefined : usersById.get(id);
}

function register({ username, email, password }) {
  requireNonBlankString(username, 'username');
  requireNonBlankString(email, 'email');
  validatePassword(password, 'password');

  if (idByUsername.has(username)) {
    throw fieldError(409, 'username', 'has already been taken');
  }
  if (idByEmail.has(email)) {
    throw fieldError(409, 'email', 'has already been taken');
  }

  const user = {
    id: nextId++,
    username,
    email,
    passwordHash: hashPassword(password),
    bio: null,
    image: null,
    createdAt: new Date().toISOString(),
  };
  usersById.set(user.id, user);
  idByUsername.set(username, user.id);
  idByEmail.set(email, user.id);

  return toUserDTO(user);
}

function login({ email, password }) {
  requireNonBlankString(email, 'email');
  requireNonBlankString(password, 'password');

  const id = idByEmail.get(email);
  const user = id === undefined ? undefined : usersById.get(id);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw fieldError(401, 'credentials', 'invalid');
  }
  return toUserDTO(user);
}

function getCurrentUser(user) {
  return toUserDTO(user);
}

// Normalizes nullable fields (bio/image): '' -> null, null stays null,
// absent keys are left untouched.
function normalizeNullable(value) {
  return value === '' ? null : value;
}

function updateCurrentUser(user, patch) {
  const next = { ...user };

  if (Object.prototype.hasOwnProperty.call(patch, 'username')) {
    requireNonBlankString(patch.username, 'username');
    if (patch.username !== user.username && idByUsername.has(patch.username)) {
      throw fieldError(409, 'username', 'has already been taken');
    }
    next.username = patch.username;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'email')) {
    requireNonBlankString(patch.email, 'email');
    if (patch.email !== user.email && idByEmail.has(patch.email)) {
      throw fieldError(409, 'email', 'has already been taken');
    }
    next.email = patch.email;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'password')) {
    validatePassword(patch.password, 'password');
    next.passwordHash = hashPassword(patch.password);
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'bio')) {
    const bio = normalizeNullable(patch.bio);
    if (bio !== null && typeof bio !== 'string') throw fieldError(422, 'bio', 'is invalid');
    next.bio = bio;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'image')) {
    const image = normalizeNullable(patch.image);
    if (image !== null && typeof image !== 'string') throw fieldError(422, 'image', 'is invalid');
    next.image = image;
  }

  if (next.username !== user.username) {
    idByUsername.delete(user.username);
    idByUsername.set(next.username, user.id);
  }
  if (next.email !== user.email) {
    idByEmail.delete(user.email);
    idByEmail.set(next.email, user.id);
  }

  Object.assign(user, next);
  usersById.set(user.id, user);

  auditLogService.record(user.username, 'update', 'user', user.username);

  return toUserDTO(user);
}

module.exports = {
  register,
  login,
  getCurrentUser,
  updateCurrentUser,
  getById,
  getByUsername,
};
