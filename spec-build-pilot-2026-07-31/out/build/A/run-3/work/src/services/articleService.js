'use strict';

// Article Service (see handoff/DESIGN.md).
// Owns `articles` and `article_tags`. On update, delegates the pre-update
// snapshot to Revision Service before applying changes (D3). Cascades
// cleanup of favorites/comments it doesn't own, since deleting an article
// invalidates rows that reference it in tables Favorite/Comment Service own.

const crypto = require('crypto');
const persistence = require('../persistence');
const { Errors } = require('../errors');
const userService = require('./userService');
const profileService = require('./profileService');
const favoriteService = require('./favoriteService');
const commentService = require('./commentService');
const revisionService = require('./revisionService');
const { toArticleDto } = require('../dto/articleDto');

function slugify(title) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomBytes(4).toString('hex');
  return `${base || 'article'}-${suffix}`;
}

function requireNonBlankString(value, field) {
  if (typeof value !== 'string' || value.length === 0) {
    throw Errors.validation(field, "can't be blank");
  }
}

function assembleDto(article, viewerId, { includeBody = true } = {}) {
  const author = userService.findById(article.authorId);
  return toArticleDto({
    article,
    tagList: persistence.articles.tagsOf(article.id),
    favorited: favoriteService.isFavorited(viewerId, article.id),
    favoritesCount: favoriteService.countFor(article.id),
    authorProfile: profileService.toProfileDto(author, viewerId),
    includeBody,
  });
}

function getBySlugOrThrow(slug) {
  const article = persistence.articles.getBySlug(slug);
  if (!article) throw Errors.notFound('article');
  return article;
}

function create(authorId, { title, description, body, tagList }) {
  requireNonBlankString(title, 'title');
  requireNonBlankString(description, 'description');
  requireNonBlankString(body, 'body');
  const tags = Array.isArray(tagList) ? tagList.filter((t) => typeof t === 'string') : [];
  const article = persistence.articles.create({
    slug: slugify(title),
    title,
    description,
    body,
    authorId,
    tagList: tags,
  });
  return assembleDto(article, authorId);
}

function getBySlug(slug, viewerId) {
  const article = getBySlugOrThrow(slug);
  return assembleDto(article, viewerId);
}

function update(slug, userId, patch) {
  const article = getBySlugOrThrow(slug);
  if (article.authorId !== userId) throw Errors.forbidden('article');

  if ('title' in patch) requireNonBlankString(patch.title, 'title');
  if ('description' in patch) requireNonBlankString(patch.description, 'description');
  if ('body' in patch) requireNonBlankString(patch.body, 'body');
  if ('tagList' in patch && !Array.isArray(patch.tagList)) {
    throw Errors.validation('tagList', 'is invalid');
  }

  // D3: snapshot the pre-update state before applying any change.
  revisionService.recordSnapshot(article.id, {
    title: article.title,
    description: article.description,
    body: article.body,
  });

  const fieldPatch = {};
  if ('title' in patch) fieldPatch.title = patch.title;
  if ('description' in patch) fieldPatch.description = patch.description;
  if ('body' in patch) fieldPatch.body = patch.body;
  persistence.articles.update(article.id, fieldPatch);

  if ('title' in patch && patch.title !== article.title) {
    persistence.articles.rename(article.id, slugify(patch.title));
  }

  if ('tagList' in patch) {
    persistence.articles.setTags(article.id, patch.tagList);
  }

  const updated = persistence.articles.getById(article.id);
  return assembleDto(updated, userId);
}

function remove(slug, userId) {
  const article = getBySlugOrThrow(slug);
  if (article.authorId !== userId) throw Errors.forbidden('article');
  // Favorite/Comment Service tables have no DB-level cascade in this design,
  // so Article Service asks each to clean up its own rows explicitly.
  // ArticleRevision's cascade is handled inside persistence.articles.delete.
  favoriteService.deleteAllForArticle(article.id);
  commentService.deleteAllForArticle(article.id);
  persistence.articles.delete(article.id);
}

function favoriteArticle(slug, userId) {
  const article = getBySlugOrThrow(slug);
  favoriteService.favorite(userId, article.id);
  return assembleDto(article, userId);
}

function unfavoriteArticle(slug, userId) {
  const article = getBySlugOrThrow(slug);
  favoriteService.unfavorite(userId, article.id);
  return assembleDto(article, userId);
}

module.exports = {
  create,
  getBySlug,
  getBySlugOrThrow,
  update,
  remove,
  favoriteArticle,
  unfavoriteArticle,
  assembleDto,
};
