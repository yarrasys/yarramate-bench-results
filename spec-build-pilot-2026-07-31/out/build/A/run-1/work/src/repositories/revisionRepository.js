'use strict';

// Persistence Layer for article_revisions. Owned exclusively by the
// Revision Store - written only from Article Service's update path (via the
// Revision Store's interface) and read only through the Revision Store's
// own author-checked query path.

const db = require('../db');

function add(articleId, snapshot) {
  const list = db.revisions.get(articleId) || [];
  list.push(snapshot);
  db.revisions.set(articleId, list);
}

function listNewestFirst(articleId) {
  const list = db.revisions.get(articleId) || [];
  return [...list].reverse();
}

function removeForArticle(articleId) {
  db.revisions.delete(articleId);
}

module.exports = { add, listNewestFirst, removeForArticle };
