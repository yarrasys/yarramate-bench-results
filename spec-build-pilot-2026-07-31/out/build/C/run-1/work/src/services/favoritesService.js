'use strict';

// Favorites Service — favorite/unfavorite an article. Owns the Favorite
// relation (user x article) as its own store, kept separate from the
// article record so Articles Service always reads it rather than
// trusting a denormalized counter. Depends on Articles Service to
// confirm the target article exists.

// Required lazily (not destructured) because Articles Service also
// depends on this module (for favoritesCount/favorited) — see the note
// in articlesService.js about the circular require.
const articlesService = require('./articlesService');
const auditLogService = require('./auditLogService');

// Favorite store: slug -> Set<userId>
const favoritersBySlug = new Map();

function assertArticleExists(slug) {
  articlesService.assertExists(slug);
}

function favorite(userId, slug) {
  assertArticleExists(slug);
  if (!favoritersBySlug.has(slug)) favoritersBySlug.set(slug, new Set());
  favoritersBySlug.get(slug).add(userId);
  auditLogService.record(userId, 'favorite', 'article', slug);
}

function unfavorite(userId, slug) {
  assertArticleExists(slug);
  const set = favoritersBySlug.get(slug);
  if (set) set.delete(userId);
  auditLogService.record(userId, 'unfavorite', 'article', slug);
}

function getCount(slug) {
  const set = favoritersBySlug.get(slug);
  return set ? set.size : 0;
}

function isFavorited(userId, slug) {
  if (!userId) return false;
  const set = favoritersBySlug.get(slug);
  return !!set && set.has(userId);
}

function deleteAllForArticle(slug) {
  favoritersBySlug.delete(slug);
}

Object.assign(module.exports, {
  favorite,
  unfavorite,
  getCount,
  isFavorited,
  deleteAllForArticle,
});
