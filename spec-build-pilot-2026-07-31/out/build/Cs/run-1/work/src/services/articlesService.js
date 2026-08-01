// Articles Service. Article authoring (create/update/delete) and browsing
// (list/get/feed). Owns the Article record. Update Article is also the
// trigger point for Article Revision Service. Depends on Favorites Service
// for favoritesCount/favorited and on Profiles Service for the embedded
// author profile. Does not store favoritesCount as a denormalized field --
// it is read from Favorites Service on every response.
const crypto = require('crypto');
const { fieldError } = require('../errors');
const { requireNonBlankString } = require('../validate');
const favoritesService = require('./favoritesService');
const profilesService = require('./profilesService');
const auditLogService = require('./auditLogService');
const articleRevisionService = require('./articleRevisionService');

// slug -> Article, insertion order preserved (Map) so newest-first listing
// is a simple reverse rather than a timestamp sort prone to millisecond ties.
const articlesBySlug = new Map();

function slugBase(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'article';
}

function uniqueSlug(title) {
  const base = slugBase(title);
  let slug;
  do {
    slug = `${base}-${crypto.randomBytes(4).toString('hex')}`;
  } while (articlesBySlug.has(slug));
  return slug;
}

function validateTagList(tagList) {
  if (tagList === undefined) return [];
  if (tagList === null || !Array.isArray(tagList)) {
    throw fieldError(422, 'tagList', 'is invalid');
  }
  for (const tag of tagList) {
    if (typeof tag !== 'string') throw fieldError(422, 'tagList', 'is invalid');
  }
  return tagList.slice();
}

function assertExists(slug) {
  const article = articlesBySlug.get(slug);
  if (!article) throw fieldError(404, 'article', 'not found');
  return article;
}

function assertAuthor(article, username) {
  if (article.authorUsername !== username) {
    throw fieldError(403, 'article', 'forbidden');
  }
}

function toArticleDTO(article, viewerUsername, { includeBody = true } = {}) {
  const dto = {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList: article.tagList.slice(),
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: favoritesService.isFavorited(viewerUsername, article.slug),
    favoritesCount: favoritesService.countFavorites(article.slug),
    author: profilesService.getProfile(article.authorUsername, viewerUsername),
  };
  if (includeBody) dto.body = article.body;
  return dto;
}

function createArticle(authorUser, { title, description, body, tagList }) {
  requireNonBlankString(title, 'title');
  requireNonBlankString(description, 'description');
  requireNonBlankString(body, 'body');
  const tags = validateTagList(tagList);

  const now = new Date().toISOString();
  const article = {
    slug: uniqueSlug(title),
    title,
    description,
    body,
    tagList: tags,
    authorUsername: authorUser.username,
    createdAt: now,
    updatedAt: now,
  };
  articlesBySlug.set(article.slug, article);

  auditLogService.record(authorUser.username, 'create', 'article', article.slug);

  return toArticleDTO(article, authorUser.username);
}

function getArticle(slug, viewerUsername) {
  const article = assertExists(slug);
  return toArticleDTO(article, viewerUsername);
}

function updateArticle(slug, requesterUser, patch) {
  const article = assertExists(slug);
  assertAuthor(article, requesterUser.username);

  const next = { title: article.title, description: article.description, body: article.body };
  if (Object.prototype.hasOwnProperty.call(patch, 'title')) {
    next.title = requireNonBlankString(patch.title, 'title');
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'description')) {
    next.description = requireNonBlankString(patch.description, 'description');
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'body')) {
    next.body = requireNonBlankString(patch.body, 'body');
  }
  let nextTagList = article.tagList;
  if (Object.prototype.hasOwnProperty.call(patch, 'tagList')) {
    nextTagList = validateTagList(patch.tagList);
  }

  // D3: capture the state being replaced as one revision, before applying it.
  articleRevisionService.recordRevision(slug, {
    title: article.title,
    description: article.description,
    body: article.body,
  });

  article.title = next.title;
  article.description = next.description;
  article.body = next.body;
  article.tagList = nextTagList;
  article.updatedAt = new Date().toISOString();

  auditLogService.record(requesterUser.username, 'update', 'article', slug);

  return toArticleDTO(article, requesterUser.username);
}

function deleteArticle(slug, requesterUser) {
  const article = assertExists(slug);
  assertAuthor(article, requesterUser.username);

  articlesBySlug.delete(slug);
  articleRevisionService.deleteRevisionsForArticle(slug);

  auditLogService.record(requesterUser.username, 'delete', 'article', slug);
}

function allArticlesNewestFirst() {
  return Array.from(articlesBySlug.values()).reverse();
}

function listArticles({ tag, author, favorited }, viewerUsername, { limit, offset }) {
  let list = allArticlesNewestFirst();
  if (tag) list = list.filter((a) => a.tagList.includes(tag));
  if (author) list = list.filter((a) => a.authorUsername === author);
  if (favorited) list = list.filter((a) => favoritesService.isFavorited(favorited, a.slug));

  const articlesCount = list.length;
  const page = list.slice(offset, offset + limit);
  return {
    articles: page.map((a) => toArticleDTO(a, viewerUsername, { includeBody: false })),
    articlesCount,
  };
}

function getFeed(viewerUsername, { limit, offset }) {
  const list = allArticlesNewestFirst().filter((a) =>
    profilesService.isFollowing(viewerUsername, a.authorUsername)
  );
  const articlesCount = list.length;
  const page = list.slice(offset, offset + limit);
  return {
    articles: page.map((a) => toArticleDTO(a, viewerUsername, { includeBody: false })),
    articlesCount,
  };
}

function listTagsInUse() {
  const tags = new Set();
  for (const article of articlesBySlug.values()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return Array.from(tags);
}

// Used by Article Revisions (D3) to enforce the author-only rule without
// duplicating the article's author lookup.
function getAuthorUsername(slug) {
  return assertExists(slug).authorUsername;
}

module.exports = {
  createArticle,
  getArticle,
  updateArticle,
  deleteArticle,
  listArticles,
  getFeed,
  listTagsInUse,
  assertExists,
  getAuthorUsername,
};
