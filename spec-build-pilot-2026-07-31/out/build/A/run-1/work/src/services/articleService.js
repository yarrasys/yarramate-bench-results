'use strict';

// Article Service: article CRUD, slug generation and uniqueness, global/tag/
// author/favorited listing, and the following-authors feed. Owns the
// articles aggregate, including its tag list. Calls Favorite Service and
// Profile Service (never their tables directly) to assemble responses.

const articleRepository = require('../repositories/articleRepository');
const articleTagRepository = require('../repositories/articleTagRepository');
const commentRepository = require('../repositories/commentRepository');
const userRepository = require('../repositories/userRepository');
const favoriteService = require('./favoriteService');
const profileService = require('./profileService');
const revisionStore = require('./revisionStore');
const { uniqueSlugFor } = require('../util/slug');
const { isBlank } = require('../util/validation');
const { validationError, notFoundError, forbiddenError } = require('../gateway/errors');

function validateTagList(tagList, errors) {
  if (tagList === undefined) return [];
  if (tagList === null || !Array.isArray(tagList)) {
    errors.tagList = ['must be an array of strings'];
    return [];
  }
  return tagList;
}

function getBySlugOrThrow(slug) {
  const row = articleRepository.findBySlug(slug);
  if (!row) throw notFoundError({ article: ['not found'] });
  return row;
}

function assemble(row, viewerId, { includeBody = true } = {}) {
  const author = userRepository.findById(row.authorId);
  const base = {
    slug: row.slug,
    title: row.title,
    description: row.description,
    tagList: articleTagRepository.getTags(row.id),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    favorited: favoriteService.isFavorited(viewerId, row.id),
    favoritesCount: favoriteService.countFavorites(row.id),
    author: profileService.buildProfileForUser(author, viewerId),
  };
  if (includeBody) base.body = row.body;
  return base;
}

function createArticle(authorId, { title, description, body, tagList }) {
  const errors = {};
  if (isBlank(title)) errors.title = ["can't be blank"];
  if (isBlank(description)) errors.description = ["can't be blank"];
  if (isBlank(body)) errors.body = ["can't be blank"];
  const tags = validateTagList(tagList, errors);
  if (Object.keys(errors).length > 0) throw validationError(errors);

  const slug = uniqueSlugFor(title);
  const row = articleRepository.create({ slug, title, description, body, authorId });
  articleTagRepository.setTags(row.id, tags);
  return assemble(row, authorId);
}

function getArticle(slug, viewerId) {
  const row = getBySlugOrThrow(slug);
  return assemble(row, viewerId);
}

function requireAuthor(row, actorId, resourceKey = 'article') {
  if (row.authorId !== actorId) {
    throw forbiddenError({ [resourceKey]: ['forbidden'] });
  }
}

function updateArticle(slug, actorId, fields) {
  const row = getBySlugOrThrow(slug);
  requireAuthor(row, actorId);

  const errors = {};
  const updates = {};
  if (Object.prototype.hasOwnProperty.call(fields, 'title')) {
    if (isBlank(fields.title)) errors.title = ["can't be blank"];
    else updates.title = fields.title;
  }
  if (Object.prototype.hasOwnProperty.call(fields, 'description')) {
    if (isBlank(fields.description)) errors.description = ["can't be blank"];
    else updates.description = fields.description;
  }
  if (Object.prototype.hasOwnProperty.call(fields, 'body')) {
    if (isBlank(fields.body)) errors.body = ["can't be blank"];
    else updates.body = fields.body;
  }
  let tags;
  if (Object.prototype.hasOwnProperty.call(fields, 'tagList')) {
    tags = validateTagList(fields.tagList, errors);
  }
  if (Object.keys(errors).length > 0) throw validationError(errors);

  revisionStore.captureBeforeUpdate(row);
  const updated = articleRepository.update(row.id, updates);
  if (tags !== undefined) articleTagRepository.setTags(row.id, tags);
  return assemble(updated, actorId);
}

function deleteArticle(slug, actorId) {
  const row = getBySlugOrThrow(slug);
  requireAuthor(row, actorId);

  revisionStore.deleteForArticle(row.id);
  commentRepository.removeByArticle(row.id);
  favoriteService.removeAllForArticle(row.id);
  articleTagRepository.deleteTags(row.id);
  articleRepository.remove(row.id);
}

function sortNewestFirst(rows) {
  return [...rows].sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
    return b.id - a.id;
  });
}

function paginate(rows, { limit, offset }) {
  const total = rows.length;
  return { page: rows.slice(offset, offset + limit), total };
}

function listArticles({ tag, author, favorited, limit, offset }, viewerId) {
  let rows = articleRepository.listAll();

  if (tag) {
    rows = rows.filter((r) => articleTagRepository.getTags(r.id).includes(tag));
  }
  if (author) {
    const authorRow = userRepository.findByUsername(author);
    rows = authorRow ? rows.filter((r) => r.authorId === authorRow.id) : [];
  }
  if (favorited) {
    const favoriterRow = userRepository.findByUsername(favorited);
    if (favoriterRow) {
      const favoritedIds = new Set(favoriteService.articleIdsFavoritedBy(favoriterRow.id));
      rows = rows.filter((r) => favoritedIds.has(r.id));
    } else {
      rows = [];
    }
  }

  rows = sortNewestFirst(rows);
  const { page, total } = paginate(rows, { limit, offset });
  return {
    articles: page.map((r) => assemble(r, viewerId, { includeBody: false })),
    articlesCount: total,
  };
}

function getFeed(viewerId, { limit, offset }) {
  const followeeIds = new Set(profileService.listFolloweeIds(viewerId));
  let rows = articleRepository.listAll().filter((r) => followeeIds.has(r.authorId));
  rows = sortNewestFirst(rows);
  const { page, total } = paginate(rows, { limit, offset });
  return {
    articles: page.map((r) => assemble(r, viewerId, { includeBody: false })),
    articlesCount: total,
  };
}

module.exports = {
  getBySlugOrThrow,
  createArticle,
  getArticle,
  updateArticle,
  deleteArticle,
  listArticles,
  getFeed,
  requireAuthor,
};
