'use strict';

// User Service: reads and updates the current user's own profile fields
// (email, username, password, bio, image). Shares the users table with Auth
// Service but not the write path - Auth Service writes at registration only.

const userRepository = require('../repositories/userRepository');
const password = require('../util/password');
const jwt = require('../util/jwt');
const { isBlank } = require('../util/validation');
const { validationError, conflictError } = require('../gateway/errors');

const MIN_PASSWORD_LENGTH = 8;

function issueToken(userId) {
  return jwt.sign({ sub: userId });
}

function toUserDTO(userRow) {
  return {
    email: userRow.email,
    token: issueToken(userRow.id),
    username: userRow.username,
    bio: userRow.bio,
    image: userRow.image,
  };
}

function getCurrentUser(userId) {
  const row = userRepository.findById(userId);
  return toUserDTO(row);
}

function validatePassword(value, errors) {
  if (isBlank(value)) {
    errors.password = ["can't be blank"];
    return;
  }
  if (value.length < MIN_PASSWORD_LENGTH) {
    errors.password = [`is too short (minimum is ${MIN_PASSWORD_LENGTH} characters)`];
  }
}

function updateCurrentUser(userId, fields) {
  const row = userRepository.findById(userId);
  const updates = {};
  const errors = {};

  if (Object.prototype.hasOwnProperty.call(fields, 'username')) {
    if (isBlank(fields.username)) {
      errors.username = ["can't be blank"];
    } else if (userRepository.usernameTaken(fields.username, userId)) {
      throw conflictError({ username: ['has already been taken'] });
    } else {
      updates.username = fields.username;
    }
  }

  if (Object.prototype.hasOwnProperty.call(fields, 'email')) {
    if (isBlank(fields.email)) {
      errors.email = ["can't be blank"];
    } else if (userRepository.emailTaken(fields.email, userId)) {
      throw conflictError({ email: ['has already been taken'] });
    } else {
      updates.email = fields.email;
    }
  }

  if (Object.prototype.hasOwnProperty.call(fields, 'password')) {
    validatePassword(fields.password, errors);
    if (!errors.password) {
      updates.passwordHash = password.hash(fields.password);
    }
  }

  if (Object.prototype.hasOwnProperty.call(fields, 'bio')) {
    updates.bio = isBlank(fields.bio) ? null : fields.bio;
  }

  if (Object.prototype.hasOwnProperty.call(fields, 'image')) {
    updates.image = isBlank(fields.image) ? null : fields.image;
  }

  if (Object.keys(errors).length > 0) {
    throw validationError(errors);
  }

  const updated = userRepository.update(row.id, updates);
  return toUserDTO(updated);
}

module.exports = { issueToken, toUserDTO, getCurrentUser, updateCurrentUser, MIN_PASSWORD_LENGTH };
