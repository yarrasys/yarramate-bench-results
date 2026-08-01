'use strict';

// Revision Service (D3, see handoff/DESIGN.md and spec/SPEC-DELTA.md).
// Owns `article_revisions`. Invoked synchronously by Article Service's
// update path with the pre-update snapshot; serves its own read endpoint.
// Cascade delete on article removal is enforced by the Persistence Layer
// (FK ON DELETE CASCADE, per the Data model), not called explicitly here.

const persistence = require('../persistence');
const { Errors } = require('../errors');

function recordSnapshot(articleId, { title, description, body }) {
  persistence.articleRevisions.create({ articleId, title, description, body });
}

function listForArticle(article, userId) {
  if (userId == null) throw Errors.unauthorized();
  if (article.authorId !== userId) throw Errors.forbidden('article');
  const revisions = persistence.articleRevisions.listForArticle(article.id).map((r) => ({
    title: r.title,
    description: r.description,
    body: r.body,
    revisedAt: r.revisedAt,
  }));
  return { revisions, revisionCount: revisions.length };
}

module.exports = { recordSnapshot, listForArticle };
