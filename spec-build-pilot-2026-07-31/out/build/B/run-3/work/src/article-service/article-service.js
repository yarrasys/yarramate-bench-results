// Article Service — owns article CRUD, the global and feed article
// listings, tag filtering, and the favorite/unfavorite relationship between
// a user and an article. On every update, delegates revision capture to the
// Revision Service before persisting the new state. Owns "Article" and
// "Favorite"; reads "User account".
const authService = require('../auth-service/auth-service');
const profileService = require('../profile-service/profile-service');
const { uniqueSlug } = require('../lib/slug');
const {
  ValidationError,
  NotFoundError,
  ForbiddenError,
} = require('../lib/errors');

let seq = 0;
// slug -> article
const articlesBySlug = new Map();
// slug -> Set<userId>
const favoritesBySlug = new Map();

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

function favoritesFor(slug) {
  return favoritesBySlug.get(slug) || new Set();
}

function toResponse(article, viewerId, { includeBody = true } = {}) {
  const author = authService.getById(article.authorId);
  const favorites = favoritesFor(article.slug);
  const base = {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList: article.tagList,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: viewerId ? favorites.has(viewerId) : false,
    favoritesCount: favorites.size,
    author: profileService.toProfile(author, viewerId),
  };
  if (includeBody) base.body = article.body;
  return base;
}

function create(authorId, { title, description, body, tagList }) {
  const errors = {};
  if (isBlank(title)) errors.title = ["can't be blank"];
  if (isBlank(description)) errors.description = ["can't be blank"];
  if (isBlank(body)) errors.body = ["can't be blank"];
  if (Object.keys(errors).length) throw new ValidationError(errors);
  if (tagList !== undefined && tagList !== null && !Array.isArray(tagList)) {
    throw new ValidationError({ tagList: ['is invalid'] });
  }

  const now = new Date().toISOString();
  const article = {
    slug: uniqueSlug(title),
    title,
    description,
    body,
    tagList: Array.isArray(tagList) ? [...tagList] : [],
    authorId,
    createdAt: now,
    updatedAt: now,
    seq: seq++,
  };
  articlesBySlug.set(article.slug, article);
  return toResponse(article, authorId);
}

function getRawBySlug(slug) {
  return articlesBySlug.get(slug) || null;
}

function requireArticle(slug) {
  const article = articlesBySlug.get(slug);
  if (!article) throw new NotFoundError('article');
  return article;
}

function getBySlug(slug, viewerId) {
  const article = requireArticle(slug);
  return toResponse(article, viewerId);
}

function assertAuthor(article, requestingUserId) {
  if (article.authorId !== requestingUserId) throw new ForbiddenError('article');
}

function update(slug, requestingUserId, patch) {
  const article = requireArticle(slug);
  assertAuthor(article, requestingUserId);

  const errors = {};
  if (Object.prototype.hasOwnProperty.call(patch, 'title') && isBlank(patch.title)) {
    errors.title = ["can't be blank"];
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'description') && isBlank(patch.description)) {
    errors.description = ["can't be blank"];
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'body') && isBlank(patch.body)) {
    errors.body = ["can't be blank"];
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'tagList')) {
    if (patch.tagList === null || !Array.isArray(patch.tagList)) {
      errors.tagList = ['is invalid'];
    }
  }
  if (Object.keys(errors).length) throw new ValidationError(errors);

  // Delegate revision capture to the Revision Service before applying the
  // new state (SPEC-DELTA D3). Lazy require: the Revision Service also
  // requires this module (to resolve author/existence), so this breaks the
  // load-order cycle.
  const revisionService = require('../revision-service/revision-service');
  revisionService.captureRevision(slug, {
    title: article.title,
    description: article.description,
    body: article.body,
  });

  if (Object.prototype.hasOwnProperty.call(patch, 'title')) article.title = patch.title;
  if (Object.prototype.hasOwnProperty.call(patch, 'description')) article.description = patch.description;
  if (Object.prototype.hasOwnProperty.call(patch, 'body')) article.body = patch.body;
  if (Object.prototype.hasOwnProperty.call(patch, 'tagList')) article.tagList = [...patch.tagList];
  article.updatedAt = new Date().toISOString();

  return toResponse(article, requestingUserId);
}

function remove(slug, requestingUserId) {
  const article = requireArticle(slug);
  assertAuthor(article, requestingUserId);

  const revisionService = require('../revision-service/revision-service');
  const commentService = require('../comment-service/comment-service');
  revisionService.deleteAllForArticle(slug);
  commentService.deleteAllForArticle(slug);
  favoritesBySlug.delete(slug);
  articlesBySlug.delete(slug);
}

function favorite(slug, userId) {
  const article = requireArticle(slug);
  const set = favoritesBySlug.get(slug) || new Set();
  set.add(userId);
  favoritesBySlug.set(slug, set);
  return toResponse(article, userId);
}

function unfavorite(slug, userId) {
  const article = requireArticle(slug);
  const set = favoritesBySlug.get(slug);
  if (set) set.delete(userId);
  return toResponse(article, userId);
}

function paginate(items, { limit = 20, offset = 0 } = {}) {
  const total = items.length;
  const page = items.slice(offset, offset + limit);
  return { items: page, total };
}

function parsePaging(query) {
  const limit = Number.isFinite(Number(query.limit)) && query.limit !== undefined
    ? parseInt(query.limit, 10)
    : 20;
  const offset = Number.isFinite(Number(query.offset)) && query.offset !== undefined
    ? parseInt(query.offset, 10)
    : 0;
  return {
    limit: Number.isNaN(limit) ? 20 : limit,
    offset: Number.isNaN(offset) ? 0 : offset,
  };
}

function list(query, viewerId) {
  let articles = [...articlesBySlug.values()].sort((a, b) => b.seq - a.seq);

  if (query.tag) {
    articles = articles.filter((a) => a.tagList.includes(query.tag));
  }
  if (query.author) {
    const author = authService.findByUsername(query.author);
    articles = author ? articles.filter((a) => a.authorId === author.id) : [];
  }
  if (query.favorited) {
    const favUser = authService.findByUsername(query.favorited);
    articles = favUser
      ? articles.filter((a) => favoritesFor(a.slug).has(favUser.id))
      : [];
  }

  const { items, total } = paginate(articles, parsePaging(query));
  return {
    articles: items.map((a) => toResponse(a, viewerId, { includeBody: false })),
    articlesCount: total,
  };
}

function feed(viewerId, query) {
  const followeeIds = new Set(profileService.followeeIds(viewerId));
  const articles = [...articlesBySlug.values()]
    .filter((a) => followeeIds.has(a.authorId))
    .sort((a, b) => b.seq - a.seq);

  const { items, total } = paginate(articles, parsePaging(query));
  return {
    articles: items.map((a) => toResponse(a, viewerId, { includeBody: false })),
    articlesCount: total,
  };
}

function listTags() {
  const tags = new Set();
  for (const article of articlesBySlug.values()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return [...tags];
}

module.exports = {
  create,
  getBySlug,
  getRawBySlug,
  update,
  remove,
  favorite,
  unfavorite,
  list,
  feed,
  listTags,
};
