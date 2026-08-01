const { store, nextId } = require('./db');

// Backing repository for the Article entity. Owned exclusively by Article
// Service -- nobody else writes title/slug/description/body/tagList.

function slugExists(slug) {
  return store.articlesBySlug.has(slug);
}

function create({ slug, title, description, body, tagList, authorId }) {
  const id = nextId('article');
  const now = new Date().toISOString();
  const row = {
    id,
    slug,
    title,
    description,
    body,
    tagList: Array.isArray(tagList) ? tagList.slice() : [],
    authorId,
    createdAt: now,
    updatedAt: now,
  };
  store.articles.set(id, row);
  store.articlesBySlug.set(slug, id);
  return row;
}

function findBySlug(slug) {
  const id = store.articlesBySlug.get(slug);
  return id ? store.articles.get(id) : null;
}

function findById(id) {
  return store.articles.get(id) || null;
}

function update(id, changes) {
  const row = store.articles.get(id);
  if (!row) return null;
  if (Object.prototype.hasOwnProperty.call(changes, 'slug') && changes.slug !== row.slug) {
    store.articlesBySlug.delete(row.slug);
    row.slug = changes.slug;
    store.articlesBySlug.set(row.slug, id);
  }
  if (Object.prototype.hasOwnProperty.call(changes, 'title')) row.title = changes.title;
  if (Object.prototype.hasOwnProperty.call(changes, 'description')) row.description = changes.description;
  if (Object.prototype.hasOwnProperty.call(changes, 'body')) row.body = changes.body;
  if (Object.prototype.hasOwnProperty.call(changes, 'tagList')) row.tagList = changes.tagList.slice();
  row.updatedAt = new Date().toISOString();
  return row;
}

function remove(id) {
  const row = store.articles.get(id);
  if (!row) return;
  store.articlesBySlug.delete(row.slug);
  store.articles.delete(id);
}

function listAll() {
  return Array.from(store.articles.values());
}

module.exports = { slugExists, create, findBySlug, findById, update, remove, listAll };
