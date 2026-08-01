'use strict';

// Article Service — owns article CRUD, the global and feed article
// listings, tag filtering, and the favorite/unfavorite relationship between
// a user and an article ("Article" and "Favorite" data objects). On every
// update, delegates revision capture to the Revision Service before
// persisting the new state. Reads "User account" only via the Profile
// Service's author-profile accessor.

const { fail } = require('../shared/errors');
const { slugify } = require('../shared/slug');
const profileService = require('../profile-service');
const authService = require('../auth-service');
const revisionService = require('../revision-service');

const articlesBySlug = new Map();
const favoritesBySlug = new Map(); // slug -> Set<userId>  ("Favorite" data object)
let nextSeq = 1;

function isBlank(v) {
  return typeof v !== 'string' || v.trim().length === 0;
}

function toSummary(article, viewerId) {
  const favorites = favoritesBySlug.get(article.slug) || new Set();
  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList: article.tagList.slice(),
    createdAt: article.createdAt.toISOString(),
    updatedAt: article.updatedAt.toISOString(),
    favorited: viewerId ? favorites.has(viewerId) : false,
    favoritesCount: favorites.size,
    author: profileService.toProfileById(article.authorId, viewerId),
  };
}

function toFull(article, viewerId) {
  return { ...toSummary(article, viewerId), body: article.body };
}

function getOrFail(slug) {
  const article = articlesBySlug.get(slug);
  if (!article) fail(404, 'article', 'not found');
  return article;
}

function create({ title, description, body, tagList } = {}, authorId) {
  if (isBlank(title)) fail(422, 'title', "can't be blank");
  if (isBlank(description)) fail(422, 'description', "can't be blank");
  if (isBlank(body)) fail(422, 'body', "can't be blank");
  if (tagList !== undefined && !Array.isArray(tagList)) fail(422, 'tagList', 'must be an array');

  const now = new Date();
  const slug = slugify(title);
  const article = {
    slug,
    title,
    description,
    body,
    tagList: tagList ? tagList.slice() : [],
    authorId,
    createdAt: now,
    updatedAt: now,
    seq: nextSeq++,
  };
  articlesBySlug.set(slug, article);
  favoritesBySlug.set(slug, new Set());
  return toFull(article, authorId);
}

function get(slug, viewerId) {
  return toFull(getOrFail(slug), viewerId);
}

function update(slug, patch = {}, userId) {
  const article = getOrFail(slug);
  if (article.authorId !== userId) fail(403, 'article', 'forbidden');

  const has = (key) => Object.prototype.hasOwnProperty.call(patch, key);
  if (has('title') && isBlank(patch.title)) fail(422, 'title', "can't be blank");
  if (has('description') && isBlank(patch.description)) fail(422, 'description', "can't be blank");
  if (has('body') && isBlank(patch.body)) fail(422, 'body', "can't be blank");
  if (has('tagList') && !Array.isArray(patch.tagList)) fail(422, 'tagList', 'must be an array');

  // Capture the pre-update state as a revision before applying the patch.
  revisionService.capture(article);

  if (has('title')) article.title = patch.title;
  if (has('description')) article.description = patch.description;
  if (has('body')) article.body = patch.body;
  if (has('tagList')) article.tagList = patch.tagList.slice();
  article.updatedAt = new Date();

  return toFull(article, userId);
}

function remove(slug, userId) {
  const article = getOrFail(slug);
  if (article.authorId !== userId) fail(403, 'article', 'forbidden');
  articlesBySlug.delete(slug);
  favoritesBySlug.delete(slug);
  revisionService.deleteAll(slug);
}

function favorite(slug, userId) {
  const article = getOrFail(slug);
  if (!favoritesBySlug.has(slug)) favoritesBySlug.set(slug, new Set());
  favoritesBySlug.get(slug).add(userId);
  return toFull(article, userId);
}

function unfavorite(slug, userId) {
  const article = getOrFail(slug);
  favoritesBySlug.get(slug)?.delete(userId);
  return toFull(article, userId);
}

function sortNewestFirst(items) {
  return items.slice().sort((a, b) => b.seq - a.seq);
}

function listArticles({ tag, author, favorited, limit = 20, offset = 0 } = {}, viewerId) {
  let items = Array.from(articlesBySlug.values());

  if (tag) items = items.filter((a) => a.tagList.includes(tag));

  if (author) {
    const authorUser = authService.getPublicUserByUsername(author);
    items = authorUser ? items.filter((a) => a.authorId === authorUser.id) : [];
  }

  if (favorited) {
    const favUser = authService.getPublicUserByUsername(favorited);
    items = favUser
      ? items.filter((a) => (favoritesBySlug.get(a.slug) || new Set()).has(favUser.id))
      : [];
  }

  items = sortNewestFirst(items);
  const total = items.length;
  const page = items.slice(offset, offset + limit);
  return { articles: page.map((a) => toSummary(a, viewerId)), articlesCount: total };
}

function feed({ limit = 20, offset = 0 } = {}, viewerId) {
  const followeeIds = new Set(profileService.getFolloweeIds(viewerId));
  let items = Array.from(articlesBySlug.values()).filter((a) => followeeIds.has(a.authorId));
  items = sortNewestFirst(items);
  const total = items.length;
  const page = items.slice(offset, offset + limit);
  return { articles: page.map((a) => toSummary(a, viewerId)), articlesCount: total };
}

function listTags() {
  const tags = new Set();
  for (const article of articlesBySlug.values()) {
    for (const t of article.tagList) tags.add(t);
  }
  return Array.from(tags);
}

// Read-only accessors used by other components (Comment Service existence
// check; API Gateway's revision author-only check).
function ensureExists(slug) {
  getOrFail(slug);
}

function getArticleAuthorId(slug) {
  return getOrFail(slug).authorId;
}

module.exports = {
  create,
  get,
  update,
  remove,
  favorite,
  unfavorite,
  listArticles,
  feed,
  listTags,
  ensureExists,
  getArticleAuthorId,
};
