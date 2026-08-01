const favoriteRepo = require('../persistence/favoriteRepo');

// Favorite Service: favorite/unfavorite an article and favorite counts.
// Owns the Favorite join; never touches Article body fields. Toggling is
// idempotent -- favoriting an already-favorited article, or unfavoriting
// one that isn't, just returns the current state.

function favorite(articleId, userId) {
  favoriteRepo.add(articleId, userId);
}

function unfavorite(articleId, userId) {
  favoriteRepo.remove(articleId, userId);
}

function getFavoriteState(articleId, userId) {
  return {
    favorited: userId != null && favoriteRepo.isFavorited(articleId, userId),
    favoritesCount: favoriteRepo.count(articleId),
  };
}

function articlesFavoritedBy(userId) {
  return favoriteRepo.articlesFavoritedBy(userId);
}

module.exports = { favorite, unfavorite, getFavoriteState, articlesFavoritedBy };
