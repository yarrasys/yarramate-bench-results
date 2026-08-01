'use strict';

// Auth Service: registration and login. Owns credential handling
// exclusively - no other component ever sees a plaintext password or the
// JWT signing key.

const userRepository = require('../repositories/userRepository');
const password = require('../util/password');
const userService = require('./userService');
const { isBlank } = require('../util/validation');
const { validationError, conflictError, unauthorizedError } = require('../gateway/errors');

function register({ username, email, password: plainPassword }) {
  const errors = {};
  if (isBlank(username)) errors.username = ["can't be blank"];
  if (isBlank(email)) errors.email = ["can't be blank"];
  if (isBlank(plainPassword)) errors.password = ["can't be blank"];
  if (Object.keys(errors).length > 0) throw validationError(errors);

  if (!isBlank(username) && plainPassword.length < userService.MIN_PASSWORD_LENGTH) {
    throw validationError({
      password: [`is too short (minimum is ${userService.MIN_PASSWORD_LENGTH} characters)`],
    });
  }

  if (userRepository.findByUsername(username)) {
    throw conflictError({ username: ['has already been taken'] });
  }
  if (userRepository.findByEmail(email)) {
    throw conflictError({ email: ['has already been taken'] });
  }

  const row = userRepository.create({ username, email, passwordHash: password.hash(plainPassword) });
  return userService.toUserDTO(row);
}

function login({ email, password: plainPassword }) {
  const errors = {};
  if (isBlank(email)) errors.email = ["can't be blank"];
  if (isBlank(plainPassword)) errors.password = ["can't be blank"];
  if (Object.keys(errors).length > 0) throw validationError(errors);

  const row = userRepository.findByEmail(email);
  if (!row || !password.verify(plainPassword, row.passwordHash)) {
    throw unauthorizedError({ credentials: ['invalid'] });
  }
  return userService.toUserDTO(row);
}

module.exports = { register, login };
