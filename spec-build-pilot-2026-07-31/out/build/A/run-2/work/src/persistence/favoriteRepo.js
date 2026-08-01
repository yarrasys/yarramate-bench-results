const { store } = require('./db');

// Backing repository for the Favorite join. Owned exclusively by Favorite
// Service; favoritesCount is always COUNT(*) over this table, never a
// stored counter.

function add(articleId, userId) {
  let set = store.favorites.get(articleId);
  if (!set) {
    set = new Set();
    store.favorites.set(articleId, set);
  }
  set.add(userId);

  let userSet = store.favoritesByUser.get(userId);
  if (!userSet) {
    userSet = new Set();
    store.favoritesByUser.set(userId, userSet);
  }
  userSet.add(articleId);
}

function remove(articleId, userId) {
  const set = store.favorites.get(articleId);
  if (set) set.delete(userId);
  const userSet = store.favoritesByUser.get(userId);
  if (userSet) userSet.delete(articleId);
}

function isFavorited(articleId, userId) {
  const set = store.favorites.get(articleId);
  return !!set && set.has(userId);
}

function count(articleId) {
  const set = store.favorites.get(articleId);
  return set ? set.size : 0;
}

function articlesFavoritedBy(userId) {
  const set = store.favoritesByUser.get(userId);
  return set ? Array.from(set) : [];
}

module.exports = { add, remove, isFavorited, count, articlesFavoritedBy };
