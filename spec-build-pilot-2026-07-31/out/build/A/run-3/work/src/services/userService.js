'use strict';

// User Service (see handoff/DESIGN.md).
// Owns the `users` table's profile fields (username, email, bio, image) and
// their mutation rules (uniqueness, format). Password mutation is delegated
// to Auth Service, which alone owns the password_hash column.

const persistence = require('../persistence');
const { Errors } = require('../errors');

function authService() {
  // Lazy require: see authService.js for why this pair breaks the cycle here.
  return require('./authService');
}

function normalizeNullable(value) {
  if (value === '') return null;
  return value;
}

function requireNonBlankString(value, field) {
  if (typeof value !== 'string' || value.length === 0) {
    throw Errors.validation(field, "can't be blank");
  }
}

function createUser({ username, email, bio, image }) {
  requireNonBlankString(username, 'username');
  requireNonBlankString(email, 'email');
  if (persistence.users.getByUsername(username)) {
    throw Errors.conflict('username', 'has already been taken');
  }
  if (persistence.users.getByEmail(email)) {
    throw Errors.conflict('email', 'has already been taken');
  }
  return persistence.users.create({ username, email, bio: bio ?? null, image: image ?? null });
}

function findById(id) {
  return persistence.users.getById(id);
}

function findByUsername(username) {
  return persistence.users.getByUsername(username);
}

function findByEmail(email) {
  return persistence.users.getByEmail(email);
}

function updateUser(userId, patch) {
  const current = persistence.users.getById(userId);
  if (!current) throw Errors.notFound('user');

  const profilePatch = {};

  if ('username' in patch) {
    requireNonBlankString(patch.username, 'username');
    if (patch.username !== current.username && persistence.users.getByUsername(patch.username)) {
      throw Errors.conflict('username', 'has already been taken');
    }
    profilePatch.username = patch.username;
  }

  if ('email' in patch) {
    requireNonBlankString(patch.email, 'email');
    if (patch.email !== current.email && persistence.users.getByEmail(patch.email)) {
      throw Errors.conflict('email', 'has already been taken');
    }
    profilePatch.email = patch.email;
  }

  if ('bio' in patch) {
    profilePatch.bio = normalizeNullable(patch.bio);
  }

  if ('image' in patch) {
    profilePatch.image = normalizeNullable(patch.image);
  }

  if ('password' in patch) {
    authService().setPassword(userId, patch.password);
  }

  const updated = persistence.users.updateProfile(userId, profilePatch);
  return updated;
}

function toUserDto(user) {
  return {
    username: user.username,
    email: user.email,
    bio: user.bio,
    image: user.image,
    token: authService().signToken(user.id),
  };
}

function toProfileFields(user) {
  return { username: user.username, bio: user.bio, image: user.image };
}

module.exports = {
  createUser,
  findById,
  findByUsername,
  findByEmail,
  updateUser,
  toUserDto,
  toProfileFields,
};
