'use strict';

// Persistence Layer: the only module permitted to touch db.users / the
// username/email indices. Owned for writes by Auth Service (create) and
// User Service (update); read freely by other services (Profile, Article,
// Comment) to resolve usernames/ids for display and filtering.

const db = require('../db');

function create({ username, email, passwordHash, bio = null, image = null }) {
  const id = ++db.seq.user;
  const now = new Date().toISOString();
  const row = { id, username, email, passwordHash, bio, image, createdAt: now, updatedAt: now };
  db.users.set(id, row);
  db.usernameIndex.set(username, id);
  db.emailIndex.set(email, id);
  return row;
}

function findById(id) {
  return db.users.get(id) || null;
}

function findByUsername(username) {
  const id = db.usernameIndex.get(username);
  return id ? db.users.get(id) : null;
}

function findByEmail(email) {
  const id = db.emailIndex.get(email);
  return id ? db.users.get(id) : null;
}

function usernameTaken(username, exceptUserId) {
  const id = db.usernameIndex.get(username);
  return id !== undefined && id !== exceptUserId;
}

function emailTaken(email, exceptUserId) {
  const id = db.emailIndex.get(email);
  return id !== undefined && id !== exceptUserId;
}

function update(id, fields) {
  const row = db.users.get(id);
  if (!row) return null;
  if (Object.prototype.hasOwnProperty.call(fields, 'username') && fields.username !== row.username) {
    db.usernameIndex.delete(row.username);
    db.usernameIndex.set(fields.username, id);
  }
  if (Object.prototype.hasOwnProperty.call(fields, 'email') && fields.email !== row.email) {
    db.emailIndex.delete(row.email);
    db.emailIndex.set(fields.email, id);
  }
  Object.assign(row, fields, { updatedAt: new Date().toISOString() });
  return row;
}

module.exports = {
  create,
  findById,
  findByUsername,
  findByEmail,
  usernameTaken,
  emailTaken,
  update,
};
