'use strict';

// Persistence Layer for the comments aggregate. Owned exclusively by
// Comment Service.

const db = require('../db');

function create({ articleId, authorId, body }) {
  const id = ++db.seq.comment;
  const now = new Date().toISOString();
  const row = { id, articleId, authorId, body, createdAt: now, updatedAt: now };
  db.comments.set(id, row);
  return row;
}

function findById(id) {
  return db.comments.get(id) || null;
}

function remove(id) {
  db.comments.delete(id);
}

function listByArticle(articleId) {
  return Array.from(db.comments.values())
    .filter((c) => c.articleId === articleId)
    .sort((a, b) => a.id - b.id);
}

function removeByArticle(articleId) {
  for (const c of Array.from(db.comments.values())) {
    if (c.articleId === articleId) db.comments.delete(c.id);
  }
}

module.exports = { create, findById, remove, listByArticle, removeByArticle };
