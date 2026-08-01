'use strict';

// Identity Service — registration, login, and the current user's own
// account (get/update). Owns the User Account record.

const { uuid } = require('../lib/ids');
const { hashPassword, verifyPassword } = require('../lib/password');
const jwt = require('../lib/jwt');
const auditLogService = require('./auditLogService');
const { unprocessable, conflict, ApiError } = require('../lib/apiError');

// User Account store: id -> { id, username, email, passwordHash, bio, image }
const usersById = new Map();
const idByUsername = new Map();
const idByEmail = new Map();

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function requireNonBlank(value, field) {
  if (isBlank(value)) throw unprocessable({ [field]: ["can't be blank"] });
}

function requirePasswordPolicy(value, field = 'password') {
  requireNonBlank(value, field);
  // NIST 800-63B: accept any length >= 8, no composition rules, accept
  // at least 64 chars (we place no upper bound).
  if (value.length < 8) {
    throw unprocessable({ [field]: ['is too short (minimum is 8 characters)'] });
  }
}

function findByUsername(username) {
  const id = idByUsername.get(username);
  return id ? usersById.get(id) : undefined;
}

function findByEmail(email) {
  const id = idByEmail.get(email);
  return id ? usersById.get(id) : undefined;
}

function getByIdOrThrow(id) {
  const user = usersById.get(id);
  if (!user) throw new ApiError(404, { user: ['not found'] });
  return user;
}

function register({ username, email, password }) {
  requireNonBlank(username, 'username');
  requireNonBlank(email, 'email');
  requirePasswordPolicy(password);

  if (idByUsername.has(username)) throw conflict('username');
  if (idByEmail.has(email)) throw conflict('email');

  const user = {
    id: uuid(),
    username,
    email,
    passwordHash: hashPassword(password),
    bio: null,
    image: null,
  };
  usersById.set(user.id, user);
  idByUsername.set(username, user.id);
  idByEmail.set(email, user.id);
  return user;
}

function login({ email, password }) {
  requireNonBlank(email, 'email');
  requireNonBlank(password, 'password');

  const user = findByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new ApiError(401, { credentials: ['invalid'] });
  }
  return user;
}

function normalizeNullable(value) {
  return value === '' ? null : value;
}

function updateUser(id, patch) {
  const user = getByIdOrThrow(id);

  if ('username' in patch) {
    requireNonBlank(patch.username, 'username');
    if (patch.username !== user.username && idByUsername.has(patch.username)) {
      throw conflict('username');
    }
  }
  if ('email' in patch) {
    requireNonBlank(patch.email, 'email');
    if (patch.email !== user.email && idByEmail.has(patch.email)) {
      throw conflict('email');
    }
  }
  if ('password' in patch) {
    requirePasswordPolicy(patch.password);
  }

  if ('username' in patch) {
    idByUsername.delete(user.username);
    user.username = patch.username;
    idByUsername.set(user.username, user.id);
  }
  if ('email' in patch) {
    idByEmail.delete(user.email);
    user.email = patch.email;
    idByEmail.set(user.email, user.id);
  }
  if ('password' in patch) {
    user.passwordHash = hashPassword(patch.password);
  }
  if ('bio' in patch) {
    user.bio = normalizeNullable(patch.bio);
  }
  if ('image' in patch) {
    user.image = normalizeNullable(patch.image);
  }
  auditLogService.record(user.id, 'update', 'user', user.username);
  return user;
}

function issueToken(user) {
  return jwt.sign({ sub: user.id });
}

function resolveToken(token) {
  const payload = jwt.verify(token);
  if (!payload || !payload.sub) return null;
  return usersById.get(payload.sub) || null;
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

module.exports = {
  register,
  login,
  updateUser,
  getByIdOrThrow,
  findByUsername,
  findByEmail,
  resolveToken,
  toUserResponse,
};
