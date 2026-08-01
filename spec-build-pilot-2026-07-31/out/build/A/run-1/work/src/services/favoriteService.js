'use strict';

// Favorite Service: favorite/unfavorite bookkeeping and the derived
// favoritesCount/favorited fields on articles. Owns the favorites join
// table and is its sole writer.

const favoriteRepository = require('../repositories/favoriteRepository');

function favorite(userId, articleId) {
  favoriteRepository.add(userId, articleId);
}

function unfavorite(userId, articleId) {
  favoriteRepository.remove(userId, articleId);
}

function isFavorited(userId, articleId) {
  return userId ? favoriteRepository.has(userId, articleId) : false;
}

function countFavorites(articleId) {
  return favoriteRepository.countForArticle(articleId);
}

function articleIdsFavoritedBy(userId) {
  return favoriteRepository.articleIdsFavoritedBy(userId);
}

function removeAllForArticle(articleId) {
  favoriteRepository.removeAllForArticle(articleId);
}

module.exports = { favorite, unfavorite, isFavorited, countFavorites, articleIdsFavoritedBy, removeAllForArticle };
