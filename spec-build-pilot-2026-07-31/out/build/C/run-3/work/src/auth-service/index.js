'use strict';

// Auth Service — owns user registration, login, credential verification,
// JWT issuance, and current-user get/update. Owns the "User account" data
// object exclusively; other components only ever see the read-only
// accessors exported at the bottom of this file (see DEVIATIONS.md for the
// one place this component's boundary was narrowed from the handoff).

const crypto = require('crypto');
const { ApiError, fail } = require('../shared/errors');
const { hashPassword, verifyPassword } = require('../shared/password');
const jwt = require('../shared/jwt');

const usersById = new Map();
const usersByUsername = new Map(); // lowercase username -> id
const usersByEmail = new Map(); // lowercase email -> id

function isBlank(v) {
  return typeof v !== 'string' || v.trim().length === 0;
}

function toUserResponse(user) {
  return {
    username: user.username,
    email: user.email,
    bio: user.bio,
    image: user.image,
    token: jwt.sign({ sub: user.id }),
  };
}

function register({ username, email, password } = {}) {
  if (isBlank(username)) fail(422, 'username', "can't be blank");
  if (isBlank(email)) fail(422, 'email', "can't be blank");
  if (isBlank(password)) fail(422, 'password', "can't be blank");
  if (usersByUsername.has(username.toLowerCase())) fail(409, 'username', 'has already been taken');
  if (usersByEmail.has(email.toLowerCase())) fail(409, 'email', 'has already been taken');

  const id = crypto.randomUUID();
  const user = {
    id,
    username,
    email,
    passwordHash: hashPassword(password),
    bio: null,
    image: null,
    createdAt: new Date(),
  };
  usersById.set(id, user);
  usersByUsername.set(username.toLowerCase(), id);
  usersByEmail.set(email.toLowerCase(), id);
  return toUserResponse(user);
}

function login({ email, password } = {}) {
  if (isBlank(email)) fail(422, 'email', "can't be blank");
  if (isBlank(password)) fail(422, 'password', "can't be blank");
  const id = usersByEmail.get(email.toLowerCase());
  const user = id && usersById.get(id);
  if (!user || !verifyPassword(password, user.passwordHash)) fail(401, 'credentials', 'invalid');
  return toUserResponse(user);
}

function verifyToken(authorizationHeader) {
  if (!authorizationHeader) return null;
  const trimmed = authorizationHeader.trim();
  const match = /^(?:Token|Bearer)\s+(.+)$/i.exec(trimmed);
  if (!match) throw new ApiError(401, { token: ['is invalid'] });
  const payload = jwt.verify(match[1]);
  if (!payload || !payload.sub || !usersById.has(payload.sub)) {
    throw new ApiError(401, { token: ['is invalid'] });
  }
  const user = usersById.get(payload.sub);
  return { id: user.id, username: user.username };
}

function getCurrentUser(userId) {
  const user = usersById.get(userId);
  if (!user) throw new ApiError(401, { token: ['is invalid'] });
  return toUserResponse(user);
}

function normalizeNullable(value) {
  return value === '' || value === null || value === undefined ? null : value;
}

function updateCurrentUser(userId, patch = {}) {
  const user = usersById.get(userId);
  if (!user) throw new ApiError(401, { token: ['is invalid'] });

  const has = (key) => Object.prototype.hasOwnProperty.call(patch, key);

  if (has('username')) {
    if (isBlank(patch.username)) fail(422, 'username', "can't be blank");
    const existingId = usersByUsername.get(patch.username.toLowerCase());
    if (existingId && existingId !== userId) fail(409, 'username', 'has already been taken');
  }
  if (has('email')) {
    if (isBlank(patch.email)) fail(422, 'email', "can't be blank");
    const existingId = usersByEmail.get(patch.email.toLowerCase());
    if (existingId && existingId !== userId) fail(409, 'email', 'has already been taken');
  }
  if (has('password')) {
    if (patch.password === null || patch.password === '') fail(422, 'password', "can't be blank");
    if (typeof patch.password !== 'string' || patch.password.length < 8) {
      fail(422, 'password', 'is too short (minimum is 8 characters)');
    }
  }

  if (has('username')) {
    usersByUsername.delete(user.username.toLowerCase());
    user.username = patch.username;
    usersByUsername.set(user.username.toLowerCase(), userId);
  }
  if (has('email')) {
    usersByEmail.delete(user.email.toLowerCase());
    user.email = patch.email;
    usersByEmail.set(user.email.toLowerCase(), userId);
  }
  if (has('password')) {
    user.passwordHash = hashPassword(patch.password);
  }
  if (has('bio')) user.bio = normalizeNullable(patch.bio);
  if (has('image')) user.image = normalizeNullable(patch.image);

  return toUserResponse(user);
}

// Read-only accessors for other components (Article/Comment/Profile Service).
// They never receive the underlying user record or password hash.
function getPublicUser(userId) {
  const user = usersById.get(userId);
  if (!user) return null;
  return { id: user.id, username: user.username, bio: user.bio, image: user.image };
}

function getPublicUserByUsername(username) {
  const id = usersByUsername.get(username.toLowerCase());
  return id ? getPublicUser(id) : null;
}

module.exports = {
  register,
  login,
  verifyToken,
  getCurrentUser,
  updateCurrentUser,
  getPublicUser,
  getPublicUserByUsername,
};
