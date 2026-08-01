const revisionRepo = require('../persistence/revisionRepo');

// Revision Store (D3): persists the pre-update snapshot of an article on
// every PUT. The only writer/reader of Revision rows; invoked only by
// Article Service, and only from inside its update transaction.

function recordPreUpdateSnapshot(articleId, { title, description, body }) {
  revisionRepo.add(articleId, { title, description, body });
}

function listRevisions(articleId) {
  return revisionRepo.listByArticle(articleId);
}

function removeAllForArticle(articleId) {
  revisionRepo.removeAllForArticle(articleId);
}

module.exports = { recordPreUpdateSnapshot, listRevisions, removeAllForArticle };
