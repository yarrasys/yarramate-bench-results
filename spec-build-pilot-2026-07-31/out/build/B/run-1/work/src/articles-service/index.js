'use strict';

const crypto = require('crypto');
const { ApiError } = require('../api-gateway/errors');
const profilesService = require('../profiles-service');
const auditLogService = require('../audit-log-service');
const articleRevisionService = require('../article-revision-service');
// Required by reference (not destructured) — see the note in
// favorites-service/index.js about the circular Articles <-> Favorites
// dependency this mirrors.
const favoritesService = require('../favorites-service');

// Articles Service: article authoring (create/update/delete) and browsing
// (list/get/feed). Owns the "Article" record. Does not store favoritesCount
// as a denormalized field — that is read from Favorites Service on every
// response. Update Article is also the trigger point for Article Revision
// Service.
const articlesBySlug = new Map();
const slugOrder = []; // insertion order, oldest first

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}

function slugify(title) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '') || 'article';
  const suffix = crypto.randomBytes(4).toString('hex');
  return `${base}-${suffix}`;
}

function requireArticle(slug) {
  const article = articlesBySlug.get(slug);
  if (!article) throw new ApiError(404, { article: ['not found'] });
  return article;
}

function exists(slug) {
  return articlesBySlug.has(slug);
}

function all() {
  return slugOrder.map((slug) => articlesBySlug.get(slug)).filter(Boolean);
}

function renderArticle(article, viewerId, { includeBody = true } = {}) {
  const base = {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList: article.tagList,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: favoritesService.isFavorited(viewerId, article.slug),
    favoritesCount: favoritesService.countFavorites(article.slug),
    author: profilesService.renderProfileById(article.authorId, viewerId),
  };
  if (includeBody) base.body = article.body;
  return base;
}

function createArticle(input, actor) {
  const errors = {};
  if (isBlank(input.title)) errors.title = ["can't be blank"];
  if (isBlank(input.description)) errors.description = ["can't be blank"];
  if (isBlank(input.body)) errors.body = ["can't be blank"];
  if (Object.keys(errors).length > 0) throw new ApiError(422, errors);

  const tagList = Array.isArray(input.tagList) ? input.tagList.slice() : [];
  const now = new Date().toISOString();
  const article = {
    slug: slugify(input.title),
    title: input.title,
    description: input.description,
    body: input.body,
    tagList,
    authorId: actor.id,
    createdAt: now,
    updatedAt: now,
  };
  articlesBySlug.set(article.slug, article);
  slugOrder.push(article.slug);

  auditLogService.recordAuditEntry(actor.id, 'create', 'article', article.slug);
  return { article: renderArticle(article, actor.id) };
}

function getArticle(slug, viewerId) {
  const article = requireArticle(slug);
  return { article: renderArticle(article, viewerId) };
}

function updateArticle(slug, patch, actor) {
  const article = requireArticle(slug);
  if (article.authorId !== actor.id) {
    throw new ApiError(403, { article: ['forbidden'] });
  }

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
  if (Object.prototype.hasOwnProperty.call(patch, 'tagList') && !Array.isArray(patch.tagList)) {
    errors.tagList = ['is invalid'];
  }
  if (Object.keys(errors).length > 0) throw new ApiError(422, errors);

  // Record Article Revision: capture the pre-update title/description/body
  // before Update Article overwrites them.
  articleRevisionService.recordRevision(slug, {
    title: article.title,
    description: article.description,
    body: article.body,
  });

  if (patch.title !== undefined) article.title = patch.title;
  if (patch.description !== undefined) article.description = patch.description;
  if (patch.body !== undefined) article.body = patch.body;
  if (patch.tagList !== undefined) article.tagList = patch.tagList.slice();

  let updatedAt = new Date().toISOString();
  if (updatedAt <= article.updatedAt) {
    // Guarantee monotonic progress even inside a single-millisecond burst.
    updatedAt = new Date(Date.parse(article.updatedAt) + 1).toISOString();
  }
  article.updatedAt = updatedAt;

  auditLogService.recordAuditEntry(actor.id, 'update', 'article', slug);
  return { article: renderArticle(article, actor.id) };
}

function deleteArticle(slug, actor) {
  const article = requireArticle(slug);
  if (article.authorId !== actor.id) {
    throw new ApiError(403, { article: ['forbidden'] });
  }

  articlesBySlug.delete(slug);
  const idx = slugOrder.indexOf(slug);
  if (idx !== -1) slugOrder.splice(idx, 1);

  favoritesService.deleteAllForArticle(slug);
  articleRevisionService.deleteRevisions(slug);
  require('../comments-service').deleteAllForArticle(slug);

  auditLogService.recordAuditEntry(actor.id, 'delete', 'article', slug);
}

function getRevisionsForAuthor(slug, actor) {
  const article = requireArticle(slug);
  if (article.authorId !== actor.id) {
    throw new ApiError(403, { article: ['forbidden'] });
  }
  return articleRevisionService.getRevisions(slug);
}

function matchesFilters(article, { tag, authorUsername, favoritedUsername }) {
  if (tag && !article.tagList.includes(tag)) return false;
  if (authorUsername) {
    const account = profilesService.renderProfileById(article.authorId, null);
    if (account.username !== authorUsername) return false;
  }
  if (favoritedUsername) {
    const identityService = require('../identity-service');
    const favUser = identityService.getByUsername(favoritedUsername);
    if (!favUser || !favoritesService.isFavorited(favUser.id, article.slug)) return false;
  }
  return true;
}

function listArticles({ tag, author, favorited, limit = 20, offset = 0 }, viewerId) {
  const newestFirst = all().slice().reverse();
  const filtered = newestFirst.filter((article) =>
    matchesFilters(article, { tag, authorUsername: author, favoritedUsername: favorited }));
  const page = filtered.slice(offset, offset + limit);
  return {
    articles: page.map((article) => renderArticle(article, viewerId, { includeBody: false })),
    articlesCount: filtered.length,
  };
}

function getFeed({ limit = 20, offset = 0 }, actor) {
  const followedIds = new Set(profilesService.getFollowedIds(actor.id));
  const newestFirst = all().slice().reverse();
  const feed = newestFirst.filter((article) => followedIds.has(article.authorId));
  const page = feed.slice(offset, offset + limit);
  return {
    articles: page.map((article) => renderArticle(article, actor.id, { includeBody: false })),
    articlesCount: feed.length,
  };
}

// Mutate module.exports in place (never reassign it): Favorites Service
// captures this module's exports object while both are mid-load in the
// A<->B require cycle described above its own require() call. Reassigning
// module.exports here would leave that earlier reference pointing at a
// stale, empty object.
Object.assign(module.exports, {
  createArticle,
  getArticle,
  updateArticle,
  deleteArticle,
  listArticles,
  getFeed,
  getRevisionsForAuthor,
  requireArticle,
  exists,
  all,
  renderArticle,
});
