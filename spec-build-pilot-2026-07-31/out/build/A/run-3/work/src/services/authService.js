'use strict';

// Auth Service (see handoff/DESIGN.md).
// Owns: registration, login, password hashing/verification, JWT
// issuance/verification, and the JWT signing secret + users.password_hash
// column (the only component that reads or writes that column).

const crypto = require('crypto');
const persistence = require('../persistence');
const { Errors } = require('../errors');

// Required lazily (not at module load) to break the authService <-> userService
// require cycle: registration needs User Service's uniqueness/format rules,
// and User Service delegates password changes back to Auth Service.
function userService() {
  return require('./userService');
}

const JWT_SECRET = crypto.randomBytes(32).toString('hex');
const MIN_PASSWORD_LENGTH = 8;

function base64url(input) {
  return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(input) {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signToken(userId) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(JSON.stringify({ sub: userId, iat: Date.now() }));
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${header}.${payload}.${signature}`;
}

function verifyToken(token) {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const claims = JSON.parse(base64urlDecode(payload));
    return typeof claims.sub === 'number' ? claims.sub : null;
  } catch {
    return null;
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw Errors.validation('password', "can't be blank");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw Errors.validation('password', `is too short (minimum is ${MIN_PASSWORD_LENGTH} characters)`);
  }
}

function register({ username, email, password }) {
  validatePassword(password);
  const user = userService().createUser({ username, email });
  persistence.users.setPasswordHash(user.id, hashPassword(password));
  return userService().toUserDto(user);
}

function login({ email, password }) {
  if (typeof email !== 'string' || email.length === 0) {
    throw Errors.validation('email', "can't be blank");
  }
  if (typeof password !== 'string' || password.length === 0) {
    throw Errors.validation('password', "can't be blank");
  }
  const user = userService().findByEmail(email);
  if (!user || !verifyPassword(password, persistence.users.getPasswordHash(user.id))) {
    throw Errors.invalidCredentials();
  }
  return userService().toUserDto(user);
}

// Delegated to by User Service when a profile update includes a new password.
function setPassword(userId, newPassword) {
  validatePassword(newPassword);
  persistence.users.setPasswordHash(userId, hashPassword(newPassword));
}

module.exports = { signToken, verifyToken, register, login, setPassword };
