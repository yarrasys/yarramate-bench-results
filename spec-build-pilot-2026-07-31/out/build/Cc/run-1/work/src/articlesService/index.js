// Articles Service: article authoring (create/update/delete) and browsing
// (list/get/feed). Owns the Article record. Update Article is also the
// trigger point for Article Revision Service. Depends on Favorites Service
// for favoritesCount/favorited and on Profiles Service for the embedded
// author profile.
const { isBlank, isPresent } = require('../util/validate');
const { uniqueSlug } = require('../util/slugify');
const { ValidationError, NotFoundError, ForbiddenError } = require('../gateway/errors');
const favoritesService = require('../favoritesService');
const profilesService = require('../profilesService');
const identityService = require('../identityService');
const auditLogService = require('../auditLogService');
const articleRevisionService = require('../articleRevisionService');

// Owned store: Article (slug, title, description, body, tagList,
// authorId, createdAt, updatedAt). favoritesCount is never stored here —
// it is read from Favorites Service on every response.
const articlesBySlug = new Map();
let sequence = 0;

function renderAuthor(article, viewerId) {
  const author = identityService.getById(article.authorId);
  return profilesService.toProfile(author, viewerId);
}

function renderFull(article, viewerId) {
  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    body: article.body,
    tagList: article.tagList,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: favoritesService.isFavorited(viewerId, article.slug),
    favoritesCount: favoritesService.countFor(article.slug),
    author: renderAuthor(article, viewerId),
  };
}

function renderListItem(article, viewerId) {
  const full = renderFull(article, viewerId);
  delete full.body;
  return full;
}

function findOrThrow(slug) {
  const article = articlesBySlug.get(slug);
  if (!article) throw new NotFoundError('article');
  return article;
}

function exists(slug) {
  return articlesBySlug.has(slug);
}

function validateTagList(tagList) {
  if (tagList === undefined) return [];
  if (!Array.isArray(tagList) || tagList.some((t) => typeof t !== 'string')) {
    throw new ValidationError({ tagList: ['is invalid'] });
  }
  return tagList;
}

function createArticle(userId, { title, description, body, tagList }) {
  const fields = {};
  if (isBlank(title)) fields.title = ["can't be blank"];
  if (isBlank(description)) fields.description = ["can't be blank"];
  if (isBlank(body)) fields.body = ["can't be blank"];
  if (Object.keys(fields).length > 0) throw new ValidationError(fields);

  const tags = validateTagList(tagList);
  const slug = uniqueSlug(title, exists);
  const now = new Date().toISOString();
  const article = {
    id: ++sequence,
    slug,
    title,
    description,
    body,
    tagList: tags,
    authorId: userId,
    createdAt: now,
    updatedAt: now,
  };
  articlesBySlug.set(slug, article);
  auditLogService.record(userId, 'create', 'article', slug);
  return renderFull(article, userId);
}

function updateArticle(userId, slug, patch) {
  const article = findOrThrow(slug);
  if (article.authorId !== userId) throw new ForbiddenError('article');

  const fields = {};
  if (isPresent(patch, 'title') && isBlank(patch.title)) fields.title = ["can't be blank"];
  if (isPresent(patch, 'description') && isBlank(patch.description)) fields.description = ["can't be blank"];
  if (isPresent(patch, 'body') && isBlank(patch.body)) fields.body = ["can't be blank"];
  if (Object.keys(fields).length > 0) throw new ValidationError(fields);

  let nextTagList = article.tagList;
  if (isPresent(patch, 'tagList')) {
    nextTagList = validateTagList(patch.tagList);
  }

  articleRevisionService.record(slug, {
    title: article.title,
    description: article.description,
    body: article.body,
  });

  if (isPresent(patch, 'title')) article.title = patch.title;
  if (isPresent(patch, 'description')) article.description = patch.description;
  if (isPresent(patch, 'body')) article.body = patch.body;
  if (isPresent(patch, 'tagList')) article.tagList = nextTagList;
  article.updatedAt = new Date().toISOString();

  auditLogService.record(userId, 'update', 'article', slug);
  return renderFull(article, userId);
}

function deleteArticle(userId, slug) {
  const article = findOrThrow(slug);
  if (article.authorId !== userId) throw new ForbiddenError('article');

  articlesBySlug.delete(slug);
  articleRevisionService.deleteForSlug(slug);
  favoritesService.deleteForSlug(slug);
  auditLogService.record(userId, 'delete', 'article', slug);
}

function getArticle(viewerId, slug) {
  const article = findOrThrow(slug);
  return renderFull(article, viewerId);
}

function allArticles() {
  return [...articlesBySlug.values()];
}

function sortedNewestFirst(list) {
  return [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : b.id - a.id));
}

function paginate(list, limit, offset) {
  const safeLimit = Number.isFinite(limit) && limit >= 0 ? limit : 20;
  const safeOffset = Number.isFinite(offset) && offset >= 0 ? offset : 0;
  return list.slice(safeOffset, safeOffset + safeLimit);
}

function listArticles(viewerId, { tag, author, favorited, limit, offset }) {
  let list = allArticles();
  if (tag) list = list.filter((a) => a.tagList.includes(tag));
  if (author) {
    const authorUser = identityService.getByUsername(author);
    list = authorUser ? list.filter((a) => a.authorId === authorUser.id) : [];
  }
  if (favorited) {
    const favoritedUser = identityService.getByUsername(favorited);
    list = favoritedUser ? list.filter((a) => favoritesService.isFavorited(favoritedUser.id, a.slug)) : [];
  }
  list = sortedNewestFirst(list);
  const page = paginate(list, limit, offset);
  return {
    articles: page.map((a) => renderListItem(a, viewerId)),
    articlesCount: list.length,
  };
}

function getFeed(viewerId, { limit, offset }) {
  const followees = profilesService.followeesOf(viewerId);
  let list = allArticles().filter((a) => followees.has(a.authorId));
  list = sortedNewestFirst(list);
  const page = paginate(list, limit, offset);
  return {
    articles: page.map((a) => renderListItem(a, viewerId)),
    articlesCount: list.length,
  };
}

function favoriteArticle(userId, slug) {
  const article = findOrThrow(slug);
  favoritesService.favorite(userId, slug);
  return renderFull(article, userId);
}

function unfavoriteArticle(userId, slug) {
  const article = findOrThrow(slug);
  favoritesService.unfavorite(userId, slug);
  return renderFull(article, userId);
}

function getRevisions(userId, slug) {
  const article = findOrThrow(slug);
  if (article.authorId !== userId) throw new ForbiddenError('article');
  const revisions = articleRevisionService.listForSlug(slug);
  return { revisions, revisionCount: revisions.length };
}

function allTags() {
  const tags = new Set();
  for (const article of articlesBySlug.values()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return [...tags].sort();
}

module.exports = {
  createArticle,
  updateArticle,
  deleteArticle,
  getArticle,
  listArticles,
  getFeed,
  favoriteArticle,
  unfavoriteArticle,
  getRevisions,
  allTags,
  exists,
};
