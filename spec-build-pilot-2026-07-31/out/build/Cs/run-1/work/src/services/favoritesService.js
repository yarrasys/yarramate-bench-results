// Favorites Service. Favorite/unfavorite an article. Owns the Favorite
// relation (user x article) as its own store, kept separate from the
// Article record so Articles Service always reads it rather than trusting a
// denormalized counter. Existence of the target article is confirmed by the
// caller (Articles Service) before either operation reaches this module.
const auditLogService = require('./auditLogService');

// slug -> Set<username>
const favoritesBySlug = new Map();

function isFavorited(username, slug) {
  if (!username) return false;
  const set = favoritesBySlug.get(slug);
  return !!set && set.has(username);
}

function countFavorites(slug) {
  const set = favoritesBySlug.get(slug);
  return set ? set.size : 0;
}

function favorite(user, slug) {
  let set = favoritesBySlug.get(slug);
  if (!set) {
    set = new Set();
    favoritesBySlug.set(slug, set);
  }
  set.add(user.username);
  auditLogService.record(user.username, 'favorite', 'article', slug);
}

function unfavorite(user, slug) {
  const set = favoritesBySlug.get(slug);
  if (set) set.delete(user.username);
  auditLogService.record(user.username, 'unfavorite', 'article', slug);
}

module.exports = { isFavorited, countFavorites, favorite, unfavorite };
