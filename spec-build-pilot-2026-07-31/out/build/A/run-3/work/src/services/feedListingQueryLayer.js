'use strict';

// Feed/Listing Query Layer (see handoff/DESIGN.md).
// The sanctioned exception to "services own their joins": GET /api/articles
// and GET /api/articles/feed need articles joined with users, follows,
// favorites, and article_tags in one query so articlesCount reflects the
// filtered set. It reads those tables directly through the Persistence
// Layer and never writes to any of them.

const persistence = require('../persistence');
const userService = require('../services/userService');
const profileService = require('../services/profileService');
const { toArticleDto } = require('../dto/articleDto');

function paginate(list, limit, offset) {
  const articlesCount = list.length;
  const page = list.slice(offset, offset + limit);
  return { articlesCount, page };
}

function toDto(article, viewerId) {
  const author = userService.findById(article.authorId);
  return toArticleDto({
    article,
    tagList: persistence.articles.tagsOf(article.id),
    favorited: persistence.favorites.isFavorited(viewerId, article.id),
    favoritesCount: persistence.favorites.countFor(article.id),
    authorProfile: profileService.toProfileDto(author, viewerId),
    includeBody: false,
  });
}

function list({ tag, author, favorited, limit = 20, offset = 0, viewerId }) {
  let all = persistence.articles.all().sort((a, b) => b.seq - a.seq);

  if (tag) {
    all = all.filter((a) => persistence.articles.tagsOf(a.id).includes(tag));
  }
  if (author) {
    const authorUser = userService.findByUsername(author);
    all = authorUser ? all.filter((a) => a.authorId === authorUser.id) : [];
  }
  if (favorited) {
    const favoritedUser = userService.findByUsername(favorited);
    if (favoritedUser) {
      const favoriteArticleIds = new Set(persistence.favorites.articleIdsFavoritedBy(favoritedUser.id));
      all = all.filter((a) => favoriteArticleIds.has(a.id));
    } else {
      all = [];
    }
  }

  const { articlesCount, page } = paginate(all, limit, offset);
  return { articles: page.map((a) => toDto(a, viewerId)), articlesCount };
}

function feed({ viewerId, limit = 20, offset = 0 }) {
  const followeeIds = new Set(persistence.follows.followeeIdsOf(viewerId));
  const all = persistence.articles
    .all()
    .filter((a) => followeeIds.has(a.authorId))
    .sort((a, b) => b.seq - a.seq);

  const { articlesCount, page } = paginate(all, limit, offset);
  return { articles: page.map((a) => toDto(a, viewerId)), articlesCount };
}

module.exports = { list, feed };
