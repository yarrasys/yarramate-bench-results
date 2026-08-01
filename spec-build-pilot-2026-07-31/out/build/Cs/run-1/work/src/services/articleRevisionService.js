// Article Revision Service (D3). Owns the Article Revision store. Articles
// Service triggers `recordRevision` once per successful article update with
// the state being replaced; this module never accepts a write except through
// that trigger. Revisions are exposed to an article's author only -- the
// author check happens in the caller (Articles Service / API Gateway route),
// this module just stores/lists/deletes by slug.
// slug -> Article Revision[], newest first (unshifted on write).
const revisionsBySlug = new Map();

function recordRevision(slug, { title, description, body }) {
  const entry = { title, description, body, revisedAt: new Date().toISOString() };
  if (!revisionsBySlug.has(slug)) revisionsBySlug.set(slug, []);
  revisionsBySlug.get(slug).unshift(entry);
}

function listRevisions(slug) {
  const revisions = revisionsBySlug.get(slug) || [];
  return { revisions, revisionCount: revisions.length };
}

function deleteRevisionsForArticle(slug) {
  revisionsBySlug.delete(slug);
}

module.exports = { recordRevision, listRevisions, deleteRevisionsForArticle };
