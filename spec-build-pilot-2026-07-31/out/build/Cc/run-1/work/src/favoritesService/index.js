// Favorites Service: favorite/unfavorite an article. Owns the Favorite
// relation (user x article) as its own store, kept separate from the
// article record so Articles Service always reads it rather than trusting
// a denormalized counter.
const auditLogService = require('../auditLogService');

// slug -> Set<userId>
const favoritesBySlug = new Map();

function favorite(userId, slug) {
  const set = favoritesBySlug.get(slug) || new Set();
  set.add(userId);
  favoritesBySlug.set(slug, set);
  auditLogService.record(userId, 'favorite', 'article', slug);
}

function unfavorite(userId, slug) {
  const set = favoritesBySlug.get(slug);
  if (set) set.delete(userId);
  auditLogService.record(userId, 'unfavorite', 'article', slug);
}

function isFavorited(userId, slug) {
  if (!userId) return false;
  const set = favoritesBySlug.get(slug);
  return !!set && set.has(userId);
}

function countFor(slug) {
  const set = favoritesBySlug.get(slug);
  return set ? set.size : 0;
}

function favoritedBy(slug) {
  return favoritesBySlug.get(slug) || new Set();
}

function deleteForSlug(slug) {
  favoritesBySlug.delete(slug);
}

module.exports = {
  favorite,
  unfavorite,
  isFavorited,
  countFor,
  favoritedBy,
  deleteForSlug,
};
