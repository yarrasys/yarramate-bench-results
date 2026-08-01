// RevisionHistoryComponent — owns ArticleRevisionData (one row per replaced
// article state). Captures the state ArticlesComponent's update is about to
// replace, serves the author-only revisions read, and drops its rows when
// ArticlesComponent deletes the article. Reads ArticleData (via
// ArticlesComponent) to resolve the article's author and current content.

const { fieldError } = require('./errors');

const revisionsBySlug = new Map(); // slug -> array, chronological (oldest first)

function captureReplacedRevision(slug, snapshot) {
  const list = revisionsBySlug.get(slug) || [];
  list.push({ ...snapshot, revisedAt: new Date().toISOString() });
  revisionsBySlug.set(slug, list);
}

function deleteRevisionsForArticle(slug) {
  revisionsBySlug.delete(slug);
}

function listArticleRevisions(slug, callerId) {
  // required at call time: ArticlesComponent requires this module too.
  const articles = require('./articles');
  const article = articles.getArticleRaw(slug);
  if (!article) throw fieldError(404, 'article', 'not found');
  if (article.authorId !== callerId) throw fieldError(403, 'article', 'forbidden');

  const revisions = (revisionsBySlug.get(slug) || []).slice().reverse();
  return { revisions, revisionCount: revisions.length };
}

exports.captureReplacedRevision = captureReplacedRevision;
exports.deleteRevisionsForArticle = deleteRevisionsForArticle;
exports.listArticleRevisions = listArticleRevisions;
