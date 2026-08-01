'use strict';

// Articles Service — article authoring (create/update/delete) and
// browsing (list/get/feed). Owns the Article record. Update Article is
// also the trigger point for Article Revision Service. Depends on
// Favorites Service for favoritesCount/favorited and on Profiles
// Service for the embedded author profile.
//
// Note on the articles <-> favorites circular require: each module
// requires the other's module object (never destructures at load time)
// and only calls into it from inside a function body, by which point
// both modules have finished initializing. This is the standard,
// well-defined pattern for a mutual CommonJS dependency.

const favoritesService = require('./favoritesService');
const profilesService = require('./profilesService');
const auditLogService = require('./auditLogService');
const articleRevisionService = require('./articleRevisionService');
const commentsService = require('./commentsService');
const { slugify } = require('../lib/slug');
const { notFound, forbidden, unprocessable } = require('../lib/apiError');

// Article store: slug -> { slug, title, description, body, tagList, authorId, createdAt, updatedAt }
const articlesBySlug = new Map();

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function requireNonBlank(value, field) {
  if (isBlank(value)) throw unprocessable({ [field]: ["can't be blank"] });
}

function assertExists(slug) {
  if (!articlesBySlug.has(slug)) throw notFound('article');
}

function getBySlugOrThrow(slug) {
  const article = articlesBySlug.get(slug);
  if (!article) throw notFound('article');
  return article;
}

function create(authorId, { title, description, body, tagList }) {
  requireNonBlank(title, 'title');
  requireNonBlank(description, 'description');
  requireNonBlank(body, 'body');
  if (tagList !== undefined && tagList !== null && !Array.isArray(tagList)) {
    throw unprocessable({ tagList: ['is invalid'] });
  }

  const now = new Date().toISOString();
  const article = {
    slug: slugify(title),
    title,
    description,
    body,
    tagList: Array.isArray(tagList) ? tagList.slice() : [],
    authorId,
    createdAt: now,
    updatedAt: now,
  };
  articlesBySlug.set(article.slug, article);
  auditLogService.record(authorId, 'create', 'article', article.slug);
  return article;
}

function update(slug, userId, patch) {
  const article = getBySlugOrThrow(slug);
  if (article.authorId !== userId) throw forbidden('article');

  if ('title' in patch) requireNonBlank(patch.title, 'title');
  if ('description' in patch) requireNonBlank(patch.description, 'description');
  if ('body' in patch) requireNonBlank(patch.body, 'body');
  if ('tagList' in patch) {
    if (patch.tagList === null || !Array.isArray(patch.tagList)) {
      throw unprocessable({ tagList: ['is invalid'] });
    }
  }

  const previous = { title: article.title, description: article.description, body: article.body };
  articleRevisionService.record(slug, previous);

  if ('title' in patch) article.title = patch.title;
  if ('description' in patch) article.description = patch.description;
  if ('body' in patch) article.body = patch.body;
  if ('tagList' in patch) article.tagList = patch.tagList.slice();
  article.updatedAt = new Date().toISOString();

  auditLogService.record(userId, 'update', 'article', slug);
  return article;
}

function remove(slug, userId) {
  const article = getBySlugOrThrow(slug);
  if (article.authorId !== userId) throw forbidden('article');

  commentsService.deleteAllForArticle(slug);
  favoritesService.deleteAllForArticle(slug);
  articleRevisionService.deleteAllForArticle(slug);
  articlesBySlug.delete(slug);

  auditLogService.record(userId, 'delete', 'article', slug);
}

function allArticlesNewestFirst() {
  return Array.from(articlesBySlug.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : b.slug.localeCompare(a.slug)));
}

function allTags() {
  const tags = new Set();
  for (const article of articlesBySlug.values()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return Array.from(tags).sort();
}

function toArticleResponse(article, viewerId) {
  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    body: article.body,
    tagList: article.tagList,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: favoritesService.isFavorited(viewerId, article.slug),
    favoritesCount: favoritesService.getCount(article.slug),
    author: profilesService.buildProfile(article.authorId, viewerId),
  };
}

function toArticleListResponse(article, viewerId) {
  const full = toArticleResponse(article, viewerId);
  delete full.body;
  return full;
}

function list({ tag, author, favorited, limit = 20, offset = 0 } = {}, viewerId) {
  let articles = allArticlesNewestFirst();

  if (tag) {
    articles = articles.filter((a) => a.tagList.includes(tag));
  }
  if (author) {
    const authorId = profilesService.resolveUserIdByUsername(author);
    articles = authorId ? articles.filter((a) => a.authorId === authorId) : [];
  }
  if (favorited) {
    const favoriterId = profilesService.resolveUserIdByUsername(favorited);
    articles = favoriterId ? articles.filter((a) => favoritesService.isFavorited(favoriterId, a.slug)) : [];
  }

  const articlesCount = articles.length;
  const page = articles.slice(offset, offset + limit);
  return {
    articles: page.map((a) => toArticleListResponse(a, viewerId)),
    articlesCount,
  };
}

function feed(viewerId, { limit = 20, offset = 0 } = {}) {
  const followeeIds = new Set(profilesService.getFolloweeIds(viewerId));
  const articles = allArticlesNewestFirst().filter((a) => followeeIds.has(a.authorId));
  const articlesCount = articles.length;
  const page = articles.slice(offset, offset + limit);
  return {
    articles: page.map((a) => toArticleListResponse(a, viewerId)),
    articlesCount,
  };
}

function get(slug, viewerId) {
  const article = getBySlugOrThrow(slug);
  return toArticleResponse(article, viewerId);
}

// Object.assign (not a reassignment): favoritesService, commentsService
// and articleRevisionService each require this module back, so this
// object must keep its identity — see the note above.
Object.assign(module.exports, {
  create,
  update,
  remove,
  get,
  list,
  feed,
  assertExists,
  getBySlugOrThrow,
  allTags,
  toArticleResponse,
});
