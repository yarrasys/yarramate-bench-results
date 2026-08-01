'use strict';

// Pure assembly helper shared by Article Service and the Feed/Listing Query
// Layer so the two callers (single-entity CRUD vs. cross-entity list views)
// don't duplicate the Article JSON shape. Takes already-fetched data; it
// does not itself read any table, so it doesn't blur either caller's data
// ownership.

function toArticleDto({ article, tagList, favorited, favoritesCount, authorProfile, includeBody = true }) {
  const dto = {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList,
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited,
    favoritesCount,
    author: authorProfile,
  };
  if (includeBody) dto.body = article.body;
  return dto;
}

module.exports = { toArticleDto };
