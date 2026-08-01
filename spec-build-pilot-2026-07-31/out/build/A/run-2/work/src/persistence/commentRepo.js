const { store, nextId } = require('./db');

// Backing repository for the Comment entity. Owned exclusively by Comment
// Service.

function create({ articleId, authorId, body }) {
  const id = nextId('comment');
  const now = new Date().toISOString();
  const row = { id, articleId, authorId, body, createdAt: now, updatedAt: now };
  store.comments.set(id, row);
  let list = store.commentsByArticle.get(articleId);
  if (!list) {
    list = [];
    store.commentsByArticle.set(articleId, list);
  }
  list.push(id);
  return row;
}

function findById(id) {
  return store.comments.get(id) || null;
}

function listByArticle(articleId) {
  const ids = store.commentsByArticle.get(articleId) || [];
  return ids.map((id) => store.comments.get(id)).filter(Boolean);
}

function remove(id) {
  const row = store.comments.get(id);
  if (!row) return;
  store.comments.delete(id);
  const list = store.commentsByArticle.get(row.articleId);
  if (list) {
    const idx = list.indexOf(id);
    if (idx !== -1) list.splice(idx, 1);
  }
}

function removeAllForArticle(articleId) {
  const list = store.commentsByArticle.get(articleId) || [];
  for (const id of list) store.comments.delete(id);
  store.commentsByArticle.delete(articleId);
}

module.exports = { create, findById, listByArticle, remove, removeAllForArticle };
