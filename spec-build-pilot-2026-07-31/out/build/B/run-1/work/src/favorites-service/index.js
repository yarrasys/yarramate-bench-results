'use strict';

const auditLogService = require('../audit-log-service');
// Required lazily-by-reference (not destructured) so this stays safe under
// the circular dependency with Articles Service: Articles Service reads
// favoritesCount/favorited from here on every response, while this module
// asks Articles Service to confirm the target article exists and to render
// the article for the favorite/unfavorite response.
const articlesService = require('../articles-service');

// Favorites Service: favorite/unfavorite an article. Owns the "Favorite"
// relation (user x article) as its own store, kept separate from the
// article record so Articles Service always reads it here rather than
// trusting a denormalized counter.
const favoritesByArticle = new Map(); // slug -> Set<userId>

function isFavorited(userId, slug) {
  if (!userId) return false;
  const set = favoritesByArticle.get(slug);
  return !!set && set.has(userId);
}

function countFavorites(slug) {
  const set = favoritesByArticle.get(slug);
  return set ? set.size : 0;
}

function listFavoritedSlugsByUser(userId) {
  const slugs = [];
  for (const [slug, set] of favoritesByArticle) {
    if (set.has(userId)) slugs.push(slug);
  }
  return slugs;
}

function deleteAllForArticle(slug) {
  favoritesByArticle.delete(slug);
}

function favorite(slug, actor) {
  articlesService.requireArticle(slug);
  const set = favoritesByArticle.get(slug) || new Set();
  set.add(actor.id);
  favoritesByArticle.set(slug, set);

  auditLogService.recordAuditEntry(actor.id, 'favorite', 'article', slug);
  return { article: articlesService.renderArticle(articlesService.requireArticle(slug), actor.id) };
}

function unfavorite(slug, actor) {
  articlesService.requireArticle(slug);
  const set = favoritesByArticle.get(slug);
  if (set) set.delete(actor.id);

  auditLogService.recordAuditEntry(actor.id, 'unfavorite', 'article', slug);
  return { article: articlesService.renderArticle(articlesService.requireArticle(slug), actor.id) };
}

// Mutate module.exports in place (never reassign it) — see the matching
// note in articles-service/index.js about why this matters for the
// Articles <-> Favorites require cycle.
Object.assign(module.exports, {
  favorite,
  unfavorite,
  isFavorited,
  countFavorites,
  listFavoritedSlugsByUser,
  deleteAllForArticle,
});
