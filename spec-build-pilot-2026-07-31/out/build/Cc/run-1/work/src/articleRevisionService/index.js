// Article Revision Service (D3). Owns the Article Revision store. Articles
// Service triggers it (Record Article Revision) once per successful article
// update with the state being replaced; it never accepts a write except
// through that trigger. Exposes an article's revisions to its author only
// (authorization for that is enforced by the caller, Articles Service).
const revisionsBySlug = new Map();

function record(slug, { title, description, body }) {
  const list = revisionsBySlug.get(slug) || [];
  list.push({ title, description, body, revisedAt: new Date().toISOString() });
  revisionsBySlug.set(slug, list);
}

function listForSlug(slug) {
  const list = revisionsBySlug.get(slug) || [];
  return [...list].reverse();
}

function deleteForSlug(slug) {
  revisionsBySlug.delete(slug);
}

module.exports = { record, listForSlug, deleteForSlug };
