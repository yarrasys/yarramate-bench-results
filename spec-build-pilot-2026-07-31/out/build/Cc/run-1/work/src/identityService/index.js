// Identity Service: registration, login, and the current user's own
// account (get/update). Owns the User Account record.
const crypto = require('crypto');
const jwt = require('./jwt');
const { isBlank, isPresent } = require('../util/validate');
const { ValidationError, UnauthorizedError, ConflictError } = require('../gateway/errors');
const auditLogService = require('../auditLogService');

// Owned store: User Account (id, username, email, passwordHash+salt, bio, image)
const usersById = new Map();
const idByUsername = new Map();
const idByEmail = new Map();
let nextId = 1;

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [saltHex, hashHex] = stored.split(':');
  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function issueToken(user) {
  return jwt.sign({ sub: user.id });
}

function toPublic(user) {
  return {
    email: user.email,
    token: issueToken(user),
    username: user.username,
    bio: user.bio,
    image: user.image,
  };
}

function getById(id) {
  return usersById.get(id) || null;
}

function getByUsername(username) {
  const id = idByUsername.get(username);
  return id ? usersById.get(id) : null;
}

function verifyToken(token) {
  const payload = jwt.verify(token);
  if (!payload || typeof payload.sub !== 'number') return null;
  return getById(payload.sub) || null;
}

function register({ username, email, password }) {
  const fields = {};
  if (isBlank(username)) fields.username = ["can't be blank"];
  if (isBlank(email)) fields.email = ["can't be blank"];
  if (isBlank(password)) fields.password = ["can't be blank"];
  if (Object.keys(fields).length > 0) throw new ValidationError(fields);

  if (idByUsername.has(username)) throw new ConflictError('username', 'has already been taken');
  if (idByEmail.has(email)) throw new ConflictError('email', 'has already been taken');

  const user = {
    id: nextId++,
    username,
    email,
    passwordHash: hashPassword(password),
    bio: null,
    image: null,
  };
  usersById.set(user.id, user);
  idByUsername.set(user.username, user.id);
  idByEmail.set(user.email, user.id);
  return toPublic(user);
}

function login({ email, password }) {
  const fields = {};
  if (isBlank(email)) fields.email = ["can't be blank"];
  if (isBlank(password)) fields.password = ["can't be blank"];
  if (Object.keys(fields).length > 0) throw new ValidationError(fields);

  const user = idByEmail.has(email) ? usersById.get(idByEmail.get(email)) : null;
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new UnauthorizedError({ credentials: ['invalid'] });
  }
  return toPublic(user);
}

function getCurrentUser(userId) {
  const user = getById(userId);
  return toPublic(user);
}

function updateCurrentUser(userId, patch) {
  const user = getById(userId);
  const fields = {};

  let nextUsername = user.username;
  let nextEmail = user.email;
  let nextPasswordHash = user.passwordHash;
  let nextBio = user.bio;
  let nextImage = user.image;

  if (isPresent(patch, 'username')) {
    if (isBlank(patch.username)) {
      fields.username = ["can't be blank"];
    } else if (patch.username !== user.username && idByUsername.has(patch.username)) {
      throw new ConflictError('username', 'has already been taken');
    } else {
      nextUsername = patch.username;
    }
  }

  if (isPresent(patch, 'email')) {
    if (isBlank(patch.email)) {
      fields.email = ["can't be blank"];
    } else if (patch.email !== user.email && idByEmail.has(patch.email)) {
      throw new ConflictError('email', 'has already been taken');
    } else {
      nextEmail = patch.email;
    }
  }

  if (isPresent(patch, 'password')) {
    if (isBlank(patch.password)) {
      fields.password = ["can't be blank"];
    } else if (patch.password.length < 8) {
      fields.password = ['is too short (minimum is 8 characters)'];
    } else {
      nextPasswordHash = hashPassword(patch.password);
    }
  }

  if (isPresent(patch, 'bio')) {
    nextBio = patch.bio === '' || patch.bio === null ? null : patch.bio;
  }

  if (isPresent(patch, 'image')) {
    nextImage = patch.image === '' || patch.image === null ? null : patch.image;
  }

  if (Object.keys(fields).length > 0) throw new ValidationError(fields);

  if (nextUsername !== user.username) {
    idByUsername.delete(user.username);
    idByUsername.set(nextUsername, user.id);
  }
  if (nextEmail !== user.email) {
    idByEmail.delete(user.email);
    idByEmail.set(nextEmail, user.id);
  }

  user.username = nextUsername;
  user.email = nextEmail;
  user.passwordHash = nextPasswordHash;
  user.bio = nextBio;
  user.image = nextImage;

  auditLogService.record(user.id, 'update', 'user', user.username);

  return toPublic(user);
}

module.exports = {
  getById,
  getByUsername,
  verifyToken,
  register,
  login,
  getCurrentUser,
  updateCurrentUser,
};
