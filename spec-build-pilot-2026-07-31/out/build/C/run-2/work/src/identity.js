// IdentityComponent — owns UserAccountData (registered-user accounts and
// credentials) and the stateless bearer JWT that identifies every
// authenticated request. Keeps no server-side session store: the JWT
// payload carries only the account's internal id.
//
// UserAccountData carries one field beyond the design's literal schema
// (username, email, password hash, bio, image): a stable internal `id`.
// Every other component references accounts by this id rather than by the
// mutable username string, so a caller renaming themselves (PUT /api/user)
// never invalidates references held by ArticlesComponent, CommentsComponent,
// FavoritesComponent, ProfileComponent, AuditLogComponent or
// RateLimiterMiddleware. See DEVIATIONS.md.

const crypto = require('crypto');
const jwt = require('./jwt');
const { ApiError, fieldError } = require('./errors');

const usersById = new Map();
const idByUsername = new Map();
const idByEmail = new Map();
let nextId = 1;

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === '';
}

function normalizeNullable(value) {
  return value === '' ? null : value;
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function setPassword(record, password) {
  const salt = crypto.randomBytes(16).toString('hex');
  record.passwordSalt = salt;
  record.passwordHash = hashPassword(password, salt);
}

function checkPassword(record, password) {
  const hash = hashPassword(password, record.passwordSalt);
  const a = Buffer.from(hash);
  const b = Buffer.from(record.passwordHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function validatePasswordPolicy(password) {
  if (isBlank(password)) throw fieldError(422, 'password', "can't be blank");
  if (password.length < 8) throw fieldError(422, 'password', 'is too short (minimum is 8 characters)');
}

function view(record) {
  return {
    email: record.email,
    token: jwt.sign({ sub: record.id }),
    username: record.username,
    bio: record.bio,
    image: record.image,
  };
}

function registerUser(input) {
  const { username, email, password } = input;
  if (isBlank(username)) throw fieldError(422, 'username', "can't be blank");
  if (isBlank(email)) throw fieldError(422, 'email', "can't be blank");
  validatePasswordPolicy(password);
  if (idByUsername.has(username)) throw fieldError(409, 'username', 'has already been taken');
  if (idByEmail.has(email)) throw fieldError(409, 'email', 'has already been taken');

  const id = nextId++;
  const record = { id, username, email, bio: null, image: null };
  setPassword(record, password);
  usersById.set(id, record);
  idByUsername.set(username, id);
  idByEmail.set(email, id);
  return view(record);
}

function login(input) {
  const { email, password } = input;
  if (isBlank(email)) throw fieldError(422, 'email', "can't be blank");
  if (isBlank(password)) throw fieldError(422, 'password', "can't be blank");
  const id = idByEmail.get(email);
  const record = id != null ? usersById.get(id) : null;
  if (!record || !checkPassword(record, password)) {
    throw fieldError(401, 'credentials', 'invalid');
  }
  return view(record);
}

function authenticateToken(token) {
  const payload = jwt.verify(token);
  if (!payload || typeof payload.sub !== 'number') return null;
  return usersById.has(payload.sub) ? payload.sub : null;
}

function getById(id) {
  return usersById.get(id) || null;
}

function findIdByUsername(username) {
  return idByUsername.has(username) ? idByUsername.get(username) : null;
}

function getCurrentUser(id) {
  const record = getById(id);
  if (!record) throw new ApiError(401, { token: ['is missing'] });
  return view(record);
}

function updateCurrentUser(id, updates) {
  const record = getById(id);
  if (!record) throw new ApiError(401, { token: ['is missing'] });
  const has = (key) => Object.prototype.hasOwnProperty.call(updates, key);

  if (has('username')) {
    if (isBlank(updates.username)) throw fieldError(422, 'username', "can't be blank");
    if (updates.username !== record.username) {
      if (idByUsername.has(updates.username)) throw fieldError(409, 'username', 'has already been taken');
      idByUsername.delete(record.username);
      record.username = updates.username;
      idByUsername.set(record.username, record.id);
    }
  }

  if (has('email')) {
    if (isBlank(updates.email)) throw fieldError(422, 'email', "can't be blank");
    if (updates.email !== record.email) {
      if (idByEmail.has(updates.email)) throw fieldError(409, 'email', 'has already been taken');
      idByEmail.delete(record.email);
      record.email = updates.email;
      idByEmail.set(record.email, record.id);
    }
  }

  if (has('password')) {
    validatePasswordPolicy(updates.password);
    setPassword(record, updates.password);
  }

  if (has('bio')) record.bio = normalizeNullable(updates.bio);
  if (has('image')) record.image = normalizeNullable(updates.image);

  return view(record);
}

exports.registerUser = registerUser;
exports.login = login;
exports.authenticateToken = authenticateToken;
exports.getById = getById;
exports.findIdByUsername = findIdByUsername;
exports.getCurrentUser = getCurrentUser;
exports.updateCurrentUser = updateCurrentUser;
