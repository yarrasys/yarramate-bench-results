const { store } = require('./db');

// Backing repository for the Revision entity (D3). Owned exclusively by
// Revision Store; invoked only by Article Service from inside the
// updateArticle transaction.

function add(articleId, { title, description, body }) {
  let list = store.revisionsByArticle.get(articleId);
  if (!list) {
    list = [];
    store.revisionsByArticle.set(articleId, list);
  }
  // Newest replaced-state first, by construction.
  list.unshift({ title, description, body, revisedAt: new Date().toISOString() });
}

function listByArticle(articleId) {
  return store.revisionsByArticle.get(articleId) || [];
}

function removeAllForArticle(articleId) {
  store.revisionsByArticle.delete(articleId);
}

module.exports = { add, listByArticle, removeAllForArticle };
