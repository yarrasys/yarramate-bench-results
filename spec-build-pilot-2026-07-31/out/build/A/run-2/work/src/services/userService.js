const userRepo = require('../persistence/userRepo');
const authService = require('./authService');
const { isBlank, hasOwn } = require('../util/validate');
const { ValidationError, NotFoundError } = require('../errors/domainErrors');

// User Service: current-user read/update. The only writer of User profile
// fields (email, username, bio, image, password) -- uniqueness checks are
// delegated to Auth Service's finders rather than querying the users table
// directly (see DEVIATIONS.md for the shared-table nuance).

function toUserResponse(user, token) {
  return {
    email: user.email,
    token,
    username: user.username,
    bio: user.bio,
    image: user.image,
  };
}

function getCurrentUser(userId, token) {
  const user = userRepo.findById(userId);
  if (!user) throw new NotFoundError('user');
  return toUserResponse(user, token);
}

function updateCurrentUser(userId, changes) {
  const user = userRepo.findById(userId);
  if (!user) throw new NotFoundError('user');

  const errors = {};
  const fields = {};

  if (hasOwn(changes, 'username')) {
    if (isBlank(changes.username)) {
      errors.username = ["can't be blank"];
    } else if (changes.username !== user.username && authService.findByUsername(changes.username)) {
      errors.username = ['has already been taken'];
    } else {
      fields.username = changes.username;
    }
  }

  if (hasOwn(changes, 'email')) {
    if (isBlank(changes.email)) {
      errors.email = ["can't be blank"];
    } else if (changes.email !== user.email && authService.findByEmail(changes.email)) {
      errors.email = ['has already been taken'];
    } else {
      fields.email = changes.email;
    }
  }

  if (hasOwn(changes, 'password')) {
    authService.validatePasswordStrength(changes.password, errors);
  }

  if (hasOwn(changes, 'bio')) {
    fields.bio = changes.bio === '' ? null : changes.bio;
  }

  if (hasOwn(changes, 'image')) {
    fields.image = changes.image === '' ? null : changes.image;
  }

  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  if (hasOwn(changes, 'password') && !isBlank(changes.password)) {
    authService.setPassword(userId, changes.password);
  }

  const updated = userRepo.updateFields(userId, fields);
  const token = authService.issueToken(updated);

  return toUserResponse(updated, token);
}

module.exports = { getCurrentUser, updateCurrentUser, toUserResponse };
