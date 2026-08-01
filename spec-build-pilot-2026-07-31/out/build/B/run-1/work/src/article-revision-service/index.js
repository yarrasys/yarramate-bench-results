'use strict';

// Article Revision Service (D3). Owns the "Article Revision" store.
// Articles Service triggers recordRevision() once per successful article
// update, with the state being replaced; this module never accepts a write
// through any other path.
const revisionsBySlug = new Map();

function recordRevision(slug, { title, description, body }) {
  const list = revisionsBySlug.get(slug) || [];
  list.push({ title, description, body, revisedAt: new Date().toISOString() });
  revisionsBySlug.set(slug, list);
}

function getRevisions(slug) {
  const list = revisionsBySlug.get(slug) || [];
  const revisions = list.slice().reverse();
  return { revisions, revisionCount: revisions.length };
}

function deleteRevisions(slug) {
  revisionsBySlug.delete(slug);
}

module.exports = { recordRevision, getRevisions, deleteRevisions };
