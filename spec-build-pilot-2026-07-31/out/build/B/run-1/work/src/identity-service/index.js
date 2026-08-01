'use strict';

const crypto = require('crypto');
const { ApiError } = require('../api-gateway/errors');
const auditLogService = require('../audit-log-service');

// Identity Service: registration, login, and the current user's own account
// (get/update). Owns the "User Account" data object exclusively — no other
// module reaches into these maps directly.
const accountsById = new Map();
const idByUsername = new Map();
const idByEmail = new Map();

let nextId = 1;
const TOKEN_SECRET = crypto.randomBytes(32);

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function signToken(id) {
  const payload = Buffer.from(JSON.stringify({ id, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return null;
  }
}

function validatePassword(password, errors) {
  if (isBlank(password)) {
    errors.password = ["can't be blank"];
    return false;
  }
  // NIST 800-63B: minimum 8 chars, must accept at least 64, no composition rules.
  if (password.length < 8) {
    errors.password = ['is too short (minimum is 8 characters)'];
    return false;
  }
  return true;
}

function renderUser(account, token) {
  return {
    email: account.email,
    token: token || signToken(account.id),
    username: account.username,
    bio: account.bio,
    image: account.image,
  };
}

function getById(id) {
  return accountsById.get(id) || null;
}

function getByUsername(username) {
  const id = idByUsername.get(username);
  return id ? accountsById.get(id) : null;
}

function register({ username, email, password }) {
  const errors = {};
  if (isBlank(username)) errors.username = ["can't be blank"];
  if (isBlank(email)) errors.email = ["can't be blank"];
  validatePassword(password, errors);
  if (Object.keys(errors).length > 0) {
    throw new ApiError(422, errors);
  }

  if (idByUsername.has(username)) {
    throw new ApiError(409, { username: ['has already been taken'] });
  }
  if (idByEmail.has(email)) {
    throw new ApiError(409, { email: ['has already been taken'] });
  }

  const account = {
    id: nextId++,
    username,
    email,
    passwordHash: hashPassword(password),
    bio: null,
    image: null,
  };
  accountsById.set(account.id, account);
  idByUsername.set(username, account.id);
  idByEmail.set(email, account.id);

  return renderUser(account);
}

function login({ email, password }) {
  const errors = {};
  if (isBlank(email)) errors.email = ["can't be blank"];
  if (isBlank(password)) errors.password = ["can't be blank"];
  if (Object.keys(errors).length > 0) {
    throw new ApiError(422, errors);
  }

  const found = idByEmail.has(email) ? accountsById.get(idByEmail.get(email)) : null;
  if (!found || !verifyPassword(password, found.passwordHash)) {
    throw new ApiError(401, { credentials: ['invalid'] });
  }

  return renderUser(found);
}

function getCurrentUser(user) {
  return renderUser(user);
}

function updateCurrentUser(user, patch) {
  const errors = {};
  const next = {};

  if (Object.prototype.hasOwnProperty.call(patch, 'username')) {
    if (isBlank(patch.username)) {
      errors.username = ["can't be blank"];
    } else if (patch.username !== user.username && idByUsername.has(patch.username)) {
      errors.username = ['has already been taken'];
    } else {
      next.username = patch.username;
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'email')) {
    if (isBlank(patch.email)) {
      errors.email = ["can't be blank"];
    } else if (patch.email !== user.email && idByEmail.has(patch.email)) {
      errors.email = ['has already been taken'];
    } else {
      next.email = patch.email;
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'password')) {
    if (validatePassword(patch.password, errors)) {
      next.passwordHash = hashPassword(patch.password);
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'bio')) {
    next.bio = patch.bio === '' ? null : patch.bio;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'image')) {
    next.image = patch.image === '' ? null : patch.image;
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(422, errors);
  }

  if (next.username && next.username !== user.username) {
    idByUsername.delete(user.username);
    idByUsername.set(next.username, user.id);
  }
  if (next.email && next.email !== user.email) {
    idByEmail.delete(user.email);
    idByEmail.set(next.email, user.id);
  }

  Object.assign(user, next);

  // Update Current User is the one mutation this component performs, and
  // it is audited: update/user with resourceId = username.
  auditLogService.recordAuditEntry(user.id, 'update', 'user', user.username);

  return renderUser(user);
}

module.exports = {
  register,
  login,
  getCurrentUser,
  updateCurrentUser,
  getById,
  getByUsername,
  verifyToken,
  renderUser,
};
