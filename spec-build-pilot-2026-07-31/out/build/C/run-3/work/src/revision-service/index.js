'use strict';

// Revision Service — invoked by the Article Service on every
// PUT /api/articles/:slug, before the new state is applied: captures the
// article's pre-update title, description, and body as one revision. Owns
// the "Article revision" data object exclusively.
//
// The author-only authorization check for GET /api/articles/:slug/revisions
// is composed at the API Gateway from this service's list() plus the
// Article Service's read-only author lookup, rather than importing the
// Article Service here — see DEVIATIONS.md (avoids a circular dependency,
// since the Article Service already depends on this service for capture).

const revisionsBySlug = new Map(); // slug -> array of revisions, newest first

function capture(article) {
  const revision = {
    title: article.title,
    description: article.description,
    body: article.body,
    revisedAt: new Date(),
  };
  if (!revisionsBySlug.has(article.slug)) revisionsBySlug.set(article.slug, []);
  revisionsBySlug.get(article.slug).unshift(revision);
}

function list(slug) {
  const revisions = revisionsBySlug.get(slug) || [];
  return {
    revisions: revisions.map((r) => ({
      title: r.title,
      description: r.description,
      body: r.body,
      revisedAt: r.revisedAt.toISOString(),
    })),
    revisionCount: revisions.length,
  };
}

function deleteAll(slug) {
  revisionsBySlug.delete(slug);
}

module.exports = { capture, list, deleteAll };
