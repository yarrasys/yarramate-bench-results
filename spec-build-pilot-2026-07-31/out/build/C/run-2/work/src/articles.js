// ArticlesComponent — owns ArticleData. Provides authoring, listing, feed
// and tag-listing behavior. Tags are derived from tagList values already
// stored on articles; there is no separate tag store. Reads FavoriteData
// (via FavoritesComponent) to compute favorited/favoritesCount, and uses
// ProfileComponent to render the embedded author Profile. Triggers
// RevisionHistoryComponent's capture-replaced-revision before an update is
// applied, and delete-revisions-for-article when the article is deleted.

const profile = require('./profile');
const favorites = require('./favorites');
const revisionHistory = require('./revisionHistory');
const identity = require('./identity');
const { uniqueSlug } = require('./slug');
const { fieldError } = require('./errors');

const articlesBySlug = new Map();
let seq = 0;

function isBlank(value) {
  return typeof value !== 'string' || value.trim() === '';
}

function nowIso() {
  return new Date().toISOString();
}

function getArticleRaw(slug) {
  return articlesBySlug.get(slug) || null;
}

function requireArticle(slug) {
  const article = getArticleRaw(slug);
  if (!article) throw fieldError(404, 'article', 'not found');
  return article;
}

function renderArticle(article, viewerId, { includeBody }) {
  const out = {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList: article.tagList.slice(),
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: favorites.isFavorited(viewerId, article.slug),
    favoritesCount: favorites.count(article.slug),
    author: profile.renderProfile(article.authorId, viewerId),
  };
  if (includeBody) out.body = article.body;
  return out;
}

function createArticle(authorId, input) {
  const { title, description, body } = input;
  if (isBlank(title)) throw fieldError(422, 'title', "can't be blank");
  if (isBlank(description)) throw fieldError(422, 'description', "can't be blank");
  if (isBlank(body)) throw fieldError(422, 'body', "can't be blank");
  const tagList = Array.isArray(input.tagList) ? input.tagList.slice() : [];

  const slug = uniqueSlug(title, (candidate) => articlesBySlug.has(candidate));
  const createdAt = nowIso();
  const article = {
    slug,
    title,
    description,
    body,
    tagList,
    authorId,
    createdAt,
    updatedAt: createdAt,
    seq: seq++,
  };
  articlesBySlug.set(slug, article);
  return renderArticle(article, authorId, { includeBody: true });
}

function getArticle(slug, viewerId) {
  const article = requireArticle(slug);
  return renderArticle(article, viewerId, { includeBody: true });
}

function updateArticle(slug, callerId, updates) {
  const article = requireArticle(slug);
  if (article.authorId !== callerId) throw fieldError(403, 'article', 'forbidden');

  const has = (key) => Object.prototype.hasOwnProperty.call(updates, key);
  const next = {};

  if (has('title')) {
    if (isBlank(updates.title)) throw fieldError(422, 'title', "can't be blank");
    next.title = updates.title;
  }
  if (has('description')) {
    if (isBlank(updates.description)) throw fieldError(422, 'description', "can't be blank");
    next.description = updates.description;
  }
  if (has('body')) {
    if (isBlank(updates.body)) throw fieldError(422, 'body', "can't be blank");
    next.body = updates.body;
  }
  if (has('tagList')) {
    if (!Array.isArray(updates.tagList)) throw fieldError(422, 'tagList', 'is invalid');
    next.tagList = updates.tagList.slice();
  }

  // Snapshot the pre-update state as a revision only once validation has
  // passed, so a rejected update never produces a spurious revision.
  revisionHistory.captureReplacedRevision(slug, {
    title: article.title,
    description: article.description,
    body: article.body,
  });

  Object.assign(article, next);
  article.updatedAt = nowIso();
  return renderArticle(article, callerId, { includeBody: true });
}

function deleteArticle(slug, callerId) {
  const article = requireArticle(slug);
  if (article.authorId !== callerId) throw fieldError(403, 'article', 'forbidden');
  articlesBySlug.delete(slug);
  favorites.dropArticle(slug);
  revisionHistory.deleteRevisionsForArticle(slug);
}

function allArticlesNewestFirst() {
  return Array.from(articlesBySlug.values()).sort((a, b) => b.seq - a.seq);
}

function matchesFilters(article, { tag, authorId, favoritedById }) {
  if (tag && !article.tagList.includes(tag)) return false;
  if (authorId !== undefined && article.authorId !== authorId) return false;
  if (favoritedById !== undefined && !favorites.isFavorited(favoritedById, article.slug)) return false;
  return true;
}

function listArticles(viewerId, { tag, author, favorited, limit, offset }) {
  let authorId;
  if (author) {
    const id = identity.findIdByUsername(author);
    authorId = id == null ? -1 : id;
  }
  let favoritedById;
  if (favorited) {
    const id = identity.findIdByUsername(favorited);
    favoritedById = id == null ? -1 : id;
  }
  const all = allArticlesNewestFirst().filter((article) =>
    matchesFilters(article, { tag, authorId, favoritedById })
  );
  const page = all.slice(offset, offset + limit);
  return {
    articles: page.map((article) => renderArticle(article, viewerId, { includeBody: false })),
    articlesCount: all.length,
  };
}

function getFeed(callerId, { limit, offset }) {
  const following = profile.followingSet(callerId);
  const all = allArticlesNewestFirst().filter((article) => following.has(article.authorId));
  const page = all.slice(offset, offset + limit);
  return {
    articles: page.map((article) => renderArticle(article, callerId, { includeBody: false })),
    articlesCount: all.length,
  };
}

function listTags() {
  const set = new Set();
  for (const article of articlesBySlug.values()) {
    for (const tag of article.tagList) set.add(tag);
  }
  return Array.from(set).sort();
}

exports.getArticleRaw = getArticleRaw;
exports.createArticle = createArticle;
exports.getArticle = getArticle;
exports.updateArticle = updateArticle;
exports.deleteArticle = deleteArticle;
exports.listArticles = listArticles;
exports.getFeed = getFeed;
exports.listTags = listTags;
exports.renderArticle = renderArticle;
