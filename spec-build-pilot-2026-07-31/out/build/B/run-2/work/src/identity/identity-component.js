// IdentityComponent — owns registered-user accounts and credentials (UserAccountData).
// Issues and verifies the stateless bearer JWT; keeps no server-side session store.
const crypto = require('crypto');
const jwt = require('./jwt');
const { blank, fieldError, ApiError } = require('../shared/errors');

// UserAccountData: one row per registered user.
let nextId = 1;
const usersById = new Map();
const idByUsername = new Map();
const idByEmail = new Map();

function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  const hashBuf = Buffer.from(hash, 'hex');
  const candidateBuf = Buffer.from(candidate, 'hex');
  return hashBuf.length === candidateBuf.length && crypto.timingSafeEqual(hashBuf, candidateBuf);
}

function validatePassword(password) {
  if (isBlank(password)) throw blank(422, 'password');
  if (typeof password !== 'string' || password.length < 8) {
    throw fieldError(422, 'password', 'is too short (minimum is 8 characters)');
  }
}

function issueToken(user) {
  return jwt.sign({ sub: user.id });
}

function toUserJSON(user, token) {
  return {
    email: user.email,
    token,
    username: user.username,
    bio: user.bio,
    image: user.image,
  };
}

function registerUser({ username, email, password }) {
  if (isBlank(username)) throw blank(422, 'username');
  if (isBlank(email)) throw blank(422, 'email');
  validatePassword(password);
  if (idByUsername.has(username)) throw fieldError(409, 'username', 'has already been taken');
  if (idByEmail.has(email)) throw fieldError(409, 'email', 'has already been taken');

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

  return toUserJSON(user, issueToken(user));
}

function login({ email, password }) {
  if (isBlank(email)) throw blank(422, 'email');
  if (isBlank(password)) throw blank(422, 'password');
  const userId = idByEmail.get(email);
  const user = userId !== undefined ? usersById.get(userId) : undefined;
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw fieldError(401, 'credentials', 'invalid');
  }
  return toUserJSON(user, issueToken(user));
}

function getCurrentUser(memberId) {
  const user = usersById.get(memberId);
  if (!user) throw new ApiError(401, { token: ['is invalid'] });
  return toUserJSON(user, issueToken(user));
}

function updateCurrentUser(memberId, updates) {
  const user = usersById.get(memberId);
  if (!user) throw new ApiError(401, { token: ['is invalid'] });

  if (Object.prototype.hasOwnProperty.call(updates, 'username')) {
    const { username } = updates;
    if (isBlank(username)) throw blank(422, 'username');
    if (username !== user.username && idByUsername.has(username)) {
      throw fieldError(409, 'username', 'has already been taken');
    }
    idByUsername.delete(user.username);
    user.username = username;
    idByUsername.set(user.username, user.id);
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'email')) {
    const { email } = updates;
    if (isBlank(email)) throw blank(422, 'email');
    if (email !== user.email && idByEmail.has(email)) {
      throw fieldError(409, 'email', 'has already been taken');
    }
    idByEmail.delete(user.email);
    user.email = email;
    idByEmail.set(user.email, user.id);
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'password')) {
    validatePassword(updates.password);
    user.passwordHash = hashPassword(updates.password);
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'bio')) {
    user.bio = updates.bio === '' ? null : updates.bio;
  }

  if (Object.prototype.hasOwnProperty.call(updates, 'image')) {
    user.image = updates.image === '' ? null : updates.image;
  }

  return toUserJSON(user, issueToken(user));
}

// Authenticate caller — verifies the stateless bearer JWT and resolves the Member.
function authenticateCaller(token) {
  const payload = jwt.verify(token);
  if (!payload) return null;
  const user = usersById.get(payload.sub);
  return user || null;
}

function findByUsername(username) {
  const id = idByUsername.get(username);
  return id !== undefined ? usersById.get(id) : undefined;
}

function findById(id) {
  return usersById.get(id);
}

module.exports = {
  registerUser,
  login,
  getCurrentUser,
  updateCurrentUser,
  authenticateCaller,
  findByUsername,
  findById,
};
