// Revision Service (SPEC-DELTA D3) — invoked by the Article Service on
// every PUT /api/articles/:slug, before the new state is applied: captures
// the article's pre-update title/description/body as one revision.
// Answers GET /api/articles/:slug/revisions, author-only.
//
// Owns "Article revision". Reads "Article" (via the Article Service, which
// owns that data) purely to resolve the article's id/author for the
// author-only check.
const { NotFoundError, ForbiddenError, UnauthorizedError } = require('../lib/errors');

// slug -> revisions, newest first
const revisionsBySlug = new Map();

function captureRevision(slug, { title, description, body }) {
  const list = revisionsBySlug.get(slug) || [];
  list.unshift({ title, description, body, revisedAt: new Date().toISOString() });
  revisionsBySlug.set(slug, list);
}

function listRevisions(slug, requestingUserId) {
  // Lazy require: Article Service also requires this module (to trigger
  // capture on update), so this breaks the load-order cycle.
  const articleService = require('../article-service/article-service');
  const article = articleService.getRawBySlug(slug);
  if (!article) throw new NotFoundError('article');
  if (!requestingUserId) throw new UnauthorizedError();
  if (article.authorId !== requestingUserId) throw new ForbiddenError('article');

  const list = revisionsBySlug.get(slug) || [];
  return {
    revisions: list.map(({ title, description, body, revisedAt }) => ({
      title,
      description,
      body,
      revisedAt,
    })),
    revisionCount: list.length,
  };
}

function deleteAllForArticle(slug) {
  revisionsBySlug.delete(slug);
}

module.exports = { captureRevision, listRevisions, deleteAllForArticle };
