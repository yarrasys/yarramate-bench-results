// FavoritesComponent — owns which members have favorited which articles
// (FavoriteData); source of the favorited/favoritesCount fields on Article
// responses. Reads ArticleData (via ArticlesComponent) only to confirm the
// target article exists before recording a favorite.
const { notFound } = require('../shared/errors');

// FavoriteData: member-to-article pairs.
const membersBySlug = new Map(); // slug -> Set(memberId)
const slugsByMember = new Map(); // memberId -> Set(slug)

function assertArticleExists(slug) {
  // Lazy require: ArticlesComponent also depends on this module.
  const articlesComponent = require('../articles/articles-component');
  const article = articlesComponent.getArticleBySlug(slug);
  if (!article) throw notFound('article');
  return article;
}

function favoriteArticle(memberId, slug) {
  assertArticleExists(slug);
  if (!membersBySlug.has(slug)) membersBySlug.set(slug, new Set());
  if (!slugsByMember.has(memberId)) slugsByMember.set(memberId, new Set());
  membersBySlug.get(slug).add(memberId);
  slugsByMember.get(memberId).add(slug);
}

function unfavoriteArticle(memberId, slug) {
  assertArticleExists(slug);
  const members = membersBySlug.get(slug);
  if (members) members.delete(memberId);
  const slugs = slugsByMember.get(memberId);
  if (slugs) slugs.delete(slug);
}

function isFavorited(memberId, slug) {
  if (memberId == null) return false;
  const members = membersBySlug.get(slug);
  return !!members && members.has(memberId);
}

function favoritesCount(slug) {
  const members = membersBySlug.get(slug);
  return members ? members.size : 0;
}

function favoritedSlugsByMember(memberId) {
  return slugsByMember.get(memberId) || new Set();
}

module.exports = {
  favoriteArticle,
  unfavoriteArticle,
  isFavorited,
  favoritesCount,
  favoritedSlugsByMember,
};
