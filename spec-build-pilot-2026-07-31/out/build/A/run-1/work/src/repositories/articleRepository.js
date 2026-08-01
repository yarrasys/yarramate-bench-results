'use strict';

// Persistence Layer for the articles aggregate. Owned exclusively by Article
// Service - the sole writer of article rows.

const db = require('../db');

function slugExists(slug) {
  return db.slugIndex.has(slug);
}

function create({ slug, title, description, body, authorId }) {
  const id = ++db.seq.article;
  const now = new Date().toISOString();
  const row = { id, slug, title, description, body, authorId, createdAt: now, updatedAt: now };
  db.articles.set(id, row);
  db.slugIndex.set(slug, id);
  return row;
}

function findById(id) {
  return db.articles.get(id) || null;
}

function findBySlug(slug) {
  const id = db.slugIndex.get(slug);
  return id ? db.articles.get(id) : null;
}

function update(id, fields) {
  const row = db.articles.get(id);
  if (!row) return null;
  Object.assign(row, fields, { updatedAt: new Date().toISOString() });
  return row;
}

function remove(id) {
  const row = db.articles.get(id);
  if (!row) return;
  db.slugIndex.delete(row.slug);
  db.articles.delete(id);
}

function listAll() {
  return Array.from(db.articles.values());
}

module.exports = { slugExists, create, findById, findBySlug, update, remove, listAll };
