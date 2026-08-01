// ArticlesComponent — owns article content (ArticleData). Provides authoring,
// listing, feed, and tag-listing behavior. Tags are derived from the tagList
// values already stored on articles; there is no separate tag store.
const identityComponent = require('../identity/identity-component');
const profileComponent = require('../profile/profile-component');
const { slugify } = require('../shared/slugify');
const { blank, notFound, forbidden, fieldError } = require('../shared/errors');

// ArticleData: one row per article.
const articlesBySlug = new Map();
let nextSeq = 1;

function isBlank(value) {
  return value === undefined || value === null || value === '';
}

function nowISO() {
  return new Date().toISOString();
}

function baseJSON(article, viewerId) {
  const favoritesComponent = require('../favorites/favorites-component');
  const author = identityComponent.findById(article.authorId);
  return {
    slug: article.slug,
    title: article.title,
    description: article.description,
    tagList: [...article.tagList],
    createdAt: article.createdAt,
    updatedAt: article.updatedAt,
    favorited: favoritesComponent.isFavorited(viewerId, article.slug),
    favoritesCount: favoritesComponent.favoritesCount(article.slug),
    author: profileComponent.toProfileJSON(author, viewerId),
  };
}

// Full representation, used for single-article responses.
function toArticleJSON(article, viewerId) {
  const json = baseJSON(article, viewerId);
  json.body = article.body;
  return json;
}

// List-item representation: omits body, per the MultipleArticlesResponse shape.
function toArticleListItemJSON(article, viewerId) {
  return baseJSON(article, viewerId);
}

function getArticleBySlug(slug) {
  return articlesBySlug.get(slug);
}

function getArticle(slug, viewerId) {
  const article = articlesBySlug.get(slug);
  if (!article) throw notFound('article');
  return toArticleJSON(article, viewerId);
}

function createArticle(authorId, { title, description, body, tagList }) {
  if (isBlank(title)) throw blank(422, 'title');
  if (isBlank(description)) throw blank(422, 'description');
  if (isBlank(body)) throw blank(422, 'body');

  const article = {
    slug: slugify(title),
    title,
    description,
    body,
    tagList: Array.isArray(tagList) ? [...tagList] : [],
    authorId,
    seq: nextSeq++,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  articlesBySlug.set(article.slug, article);
  return toArticleJSON(article, authorId);
}

function updateArticle(slug, authorId, updates) {
  const article = articlesBySlug.get(slug);
  if (!article) throw notFound('article');
  if (article.authorId !== authorId) throw forbidden('article');

  const revisionHistoryComponent = require('../revision-history/revision-history-component');
  revisionHistoryComponent.captureReplacedRevision(slug);

  if (Object.prototype.hasOwnProperty.call(updates, 'title')) {
    if (isBlank(updates.title)) throw blank(422, 'title');
    article.title = updates.title;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'description')) {
    if (isBlank(updates.description)) throw blank(422, 'description');
    article.description = updates.description;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'body')) {
    if (isBlank(updates.body)) throw blank(422, 'body');
    article.body = updates.body;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'tagList')) {
    if (!Array.isArray(updates.tagList)) {
      throw fieldError(422, 'tagList', "can't be null");
    }
    article.tagList = [...updates.tagList];
  }
  article.updatedAt = nowISO();

  return toArticleJSON(article, authorId);
}

function deleteArticle(slug, authorId) {
  const article = articlesBySlug.get(slug);
  if (!article) throw notFound('article');
  if (article.authorId !== authorId) throw forbidden('article');

  const revisionHistoryComponent = require('../revision-history/revision-history-component');
  articlesBySlug.delete(slug);
  revisionHistoryComponent.deleteRevisionsForArticle(slug);
}

function paginate(list, { limit, offset }) {
  const total = list.length;
  const start = offset;
  const end = offset + limit;
  return { items: list.slice(start, end), total };
}

function listArticles({ tag, author, favorited, limit, offset }, viewerId) {
  const favoritesComponent = require('../favorites/favorites-component');
  let candidates = [...articlesBySlug.values()];

  if (tag) {
    candidates = candidates.filter((a) => a.tagList.includes(tag));
  }
  if (author) {
    const authorUser = identityComponent.findByUsername(author);
    const authorId = authorUser ? authorUser.id : -1;
    candidates = candidates.filter((a) => a.authorId === authorId);
  }
  if (favorited) {
    const favoritedUser = identityComponent.findByUsername(favorited);
    const favoritedSlugs = favoritedUser ? favoritesComponent.favoritedSlugsByMember(favoritedUser.id) : new Set();
    candidates = candidates.filter((a) => favoritedSlugs.has(a.slug));
  }

  candidates.sort((a, b) => b.seq - a.seq);
  const { items, total } = paginate(candidates, { limit, offset });
  return {
    articles: items.map((a) => toArticleListItemJSON(a, viewerId)),
    articlesCount: total,
  };
}

function getFeed(viewerId, { limit, offset }) {
  const followedIds = profileComponent.followedIds(viewerId);
  const candidates = [...articlesBySlug.values()]
    .filter((a) => followedIds.has(a.authorId))
    .sort((a, b) => b.seq - a.seq);
  const { items, total } = paginate(candidates, { limit, offset });
  return {
    articles: items.map((a) => toArticleListItemJSON(a, viewerId)),
    articlesCount: total,
  };
}

function listTags() {
  const tags = new Set();
  for (const article of articlesBySlug.values()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return [...tags];
}

module.exports = {
  createArticle,
  getArticle,
  getArticleBySlug,
  updateArticle,
  deleteArticle,
  listArticles,
  getFeed,
  listTags,
  toArticleJSON,
};
