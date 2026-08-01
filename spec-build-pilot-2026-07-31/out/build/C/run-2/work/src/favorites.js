// FavoritesComponent — owns FavoriteData (member-to-article pairs) and is
// the source of the favorited/favoritesCount fields on Article responses.
// Reads ArticleData (via ArticlesComponent) to confirm the target article
// exists before recording a favorite.

const { fieldError } = require('./errors');

const favoritersBySlug = new Map(); // slug -> Set(memberId)

function ensureArticleExists(slug) {
  // required at call time, not module-load time: ArticlesComponent requires
  // this module too, so the two are mutually referential.
  const articles = require('./articles');
  if (!articles.getArticleRaw(slug)) throw fieldError(404, 'article', 'not found');
}

function favorite(memberId, slug) {
  ensureArticleExists(slug);
  let set = favoritersBySlug.get(slug);
  if (!set) {
    set = new Set();
    favoritersBySlug.set(slug, set);
  }
  set.add(memberId);
}

function unfavorite(memberId, slug) {
  ensureArticleExists(slug);
  const set = favoritersBySlug.get(slug);
  if (set) set.delete(memberId);
}

function isFavorited(memberId, slug) {
  if (memberId == null) return false;
  const set = favoritersBySlug.get(slug);
  return !!set && set.has(memberId);
}

function count(slug) {
  const set = favoritersBySlug.get(slug);
  return set ? set.size : 0;
}

function favoritedByMember(memberId) {
  const set = new Set();
  for (const [slug, favoriters] of favoritersBySlug) {
    if (favoriters.has(memberId)) set.add(slug);
  }
  return set;
}

function dropArticle(slug) {
  favoritersBySlug.delete(slug);
}

exports.favorite = favorite;
exports.unfavorite = unfavorite;
exports.isFavorited = isFavorited;
exports.count = count;
exports.favoritedByMember = favoritedByMember;
exports.dropArticle = dropArticle;
