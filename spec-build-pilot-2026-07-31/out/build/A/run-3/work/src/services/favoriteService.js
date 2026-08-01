'use strict';

// Favorite Service (see handoff/DESIGN.md).
// Owns the `favorites` join and favoritesCount.

const persistence = require('../persistence');

function favorite(userId, articleId) {
  persistence.favorites.add(userId, articleId);
}

function unfavorite(userId, articleId) {
  persistence.favorites.remove(userId, articleId);
}

function isFavorited(userId, articleId) {
  return persistence.favorites.isFavorited(userId, articleId);
}

function countFor(articleId) {
  return persistence.favorites.countFor(articleId);
}

function deleteAllForArticle(articleId) {
  persistence.favorites.deleteAllForArticle(articleId);
}

module.exports = { favorite, unfavorite, isFavorited, countFor, deleteAllForArticle };
