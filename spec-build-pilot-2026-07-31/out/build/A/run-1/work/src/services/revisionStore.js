'use strict';

// Revision Store (D3): owns article revision snapshots created on every
// update, and the author-only revision read path. Written only by Article
// Service's update path (in the same call as the update) and read only
// through its own author-checked query path - it does not expose a general
// query interface to other services.

const revisionRepository = require('../repositories/revisionRepository');
const { forbiddenError } = require('../gateway/errors');

function captureBeforeUpdate(articleRow) {
  revisionRepository.add(articleRow.id, {
    title: articleRow.title,
    description: articleRow.description,
    body: articleRow.body,
    revisedAt: new Date().toISOString(),
  });
}

function getRevisions(articleRow, viewerId) {
  if (articleRow.authorId !== viewerId) {
    throw forbiddenError({ article: ['forbidden'] });
  }
  const revisions = revisionRepository.listNewestFirst(articleRow.id);
  return { revisions, revisionCount: revisions.length };
}

function deleteForArticle(articleId) {
  revisionRepository.removeForArticle(articleId);
}

module.exports = { captureBeforeUpdate, getRevisions, deleteForArticle };
