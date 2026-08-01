// RevisionHistoryComponent — captures the article state that ArticlesComponent's
// update operation is about to replace, and serves the author-only
// GET /api/articles/{slug}/revisions read. Revisions are deleted when
// ArticlesComponent deletes the article (SPEC-DELTA D3).
// Reads ArticleData (via ArticlesComponent) to resolve the article's author
// for authorization and to snapshot the title/description/body being replaced.
const { notFound, forbidden } = require('../shared/errors');

// ArticleRevisionData: one row per replaced article state.
const revisionsBySlug = new Map();
let nextSeq = 1;

function nowISO() {
  return new Date().toISOString();
}

function captureReplacedRevision(slug) {
  const articlesComponent = require('../articles/articles-component');
  const article = articlesComponent.getArticleBySlug(slug);
  if (!article) return;

  const revision = {
    seq: nextSeq++,
    slug,
    title: article.title,
    description: article.description,
    body: article.body,
    revisedAt: nowISO(),
  };
  if (!revisionsBySlug.has(slug)) revisionsBySlug.set(slug, []);
  revisionsBySlug.get(slug).push(revision);
}

function deleteRevisionsForArticle(slug) {
  revisionsBySlug.delete(slug);
}

function toRevisionJSON(revision) {
  return {
    title: revision.title,
    description: revision.description,
    body: revision.body,
    revisedAt: revision.revisedAt,
  };
}

function listArticleRevisions(slug, callerId) {
  const articlesComponent = require('../articles/articles-component');
  const article = articlesComponent.getArticleBySlug(slug);
  if (!article) throw notFound('article');
  if (article.authorId !== callerId) throw forbidden('article');

  const revisions = (revisionsBySlug.get(slug) || []).slice().sort((a, b) => b.seq - a.seq);
  return {
    revisions: revisions.map(toRevisionJSON),
    revisionCount: revisions.length,
  };
}

module.exports = { captureReplacedRevision, deleteRevisionsForArticle, listArticleRevisions };
