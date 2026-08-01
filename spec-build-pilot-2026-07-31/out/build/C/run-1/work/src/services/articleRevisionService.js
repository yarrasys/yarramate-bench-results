'use strict';

// Article Revision Service (D3) — owns the article revision store.
// Articles Service triggers it once per successful article update with
// the state being replaced; it never accepts a write except through
// that trigger. Exposes an article's revisions to its author only.

const { makeSequence } = require('../lib/ids');
const { forbidden } = require('../lib/apiError');
// Lazy-style require of the mutual dependency: Articles Service already
// requires this module, so this reference is only ever dereferenced
// from inside a function body (see the note in articlesService.js).
const articlesService = require('./articlesService');

const nextSeq = makeSequence();

// Revision store: slug -> [{ title, description, body, revisedAt, seq }]
const revisionsBySlug = new Map();

function record(slug, { title, description, body }) {
  if (!revisionsBySlug.has(slug)) revisionsBySlug.set(slug, []);
  revisionsBySlug.get(slug).push({
    title,
    description,
    body,
    revisedAt: new Date().toISOString(),
    seq: nextSeq(),
  });
}

function list(slug) {
  const revisions = revisionsBySlug.get(slug) || [];
  return revisions
    .slice()
    .sort((a, b) => b.seq - a.seq)
    .map(({ title, description, body, revisedAt }) => ({ title, description, body, revisedAt }));
}

function deleteAllForArticle(slug) {
  revisionsBySlug.delete(slug);
}

// Article Revisions (application service) — GET /api/articles/:slug/revisions.
// Read-only, auth required (enforced by the gateway), author-only here.
function listForViewer(slug, viewerId) {
  const article = articlesService.getBySlugOrThrow(slug);
  if (article.authorId !== viewerId) throw forbidden('article');
  const revisions = list(slug);
  return { revisions, revisionCount: revisions.length };
}

// Object.assign (not a reassignment) so modules that captured this
// exports object earlier in a circular require chain still see these
// properties once they're attached.
Object.assign(module.exports, { record, list, deleteAllForArticle, listForViewer });
