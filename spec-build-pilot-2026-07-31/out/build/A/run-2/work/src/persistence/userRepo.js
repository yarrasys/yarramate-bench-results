const { store, nextId } = require('./db');

// Backing repository for the User entity. Column-level ownership is split
// per handoff/DESIGN.md (Auth Service: credentials; User Service: profile
// fields) but both legitimately reach this single physical table through
// the Persistence Layer -- see DEVIATIONS.md for why this isn't treated as
// a boundary violation.

function create({ username, email, passwordHash }) {
  const id = nextId('user');
  const row = {
    id,
    username,
    email,
    passwordHash,
    bio: null,
    image: null,
    createdAt: new Date().toISOString(),
  };
  store.users.set(id, row);
  store.usersByUsername.set(username, id);
  store.usersByEmail.set(email, id);
  return row;
}

function findById(id) {
  return store.users.get(id) || null;
}

function findByUsername(username) {
  const id = store.usersByUsername.get(username);
  return id ? store.users.get(id) : null;
}

function findByEmail(email) {
  const id = store.usersByEmail.get(email);
  return id ? store.users.get(id) : null;
}

function updateFields(id, fields) {
  const row = store.users.get(id);
  if (!row) return null;
  if (Object.prototype.hasOwnProperty.call(fields, 'username') && fields.username !== row.username) {
    store.usersByUsername.delete(row.username);
    row.username = fields.username;
    store.usersByUsername.set(row.username, id);
  }
  if (Object.prototype.hasOwnProperty.call(fields, 'email') && fields.email !== row.email) {
    store.usersByEmail.delete(row.email);
    row.email = fields.email;
    store.usersByEmail.set(row.email, id);
  }
  if (Object.prototype.hasOwnProperty.call(fields, 'bio')) row.bio = fields.bio;
  if (Object.prototype.hasOwnProperty.call(fields, 'image')) row.image = fields.image;
  if (Object.prototype.hasOwnProperty.call(fields, 'passwordHash')) row.passwordHash = fields.passwordHash;
  return row;
}

module.exports = { create, findById, findByUsername, findByEmail, updateFields };
