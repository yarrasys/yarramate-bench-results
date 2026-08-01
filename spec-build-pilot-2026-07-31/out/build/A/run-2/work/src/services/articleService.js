const articleRepo = require('../persistence/articleRepo');
const authService = require('./authService');
const profileService = require('./profileService');
const favoriteService = require('./favoriteService');
const revisionStore = require('./revisionStore');
const { generateUniqueSlug } = require('../util/slugGenerator');
const { isBlank, hasOwn } = require('../util/validate');
const { transaction } = require('../persistence/db');
const { NotFoundError, ForbiddenError, ValidationError } = require('../errors/domainErrors');

// Article Service: article CRUD, listing/filtering, and the feed. The only
// writer of Article rows and the only component permitted to invoke
// Revision Store writes. Comment/Favorite Service cleanup on delete is
// reached through their public interfaces, never their repositories.
let commentService = null;
function setCommentService(svc) {
  commentService = svc;
}

function toProfileView(authorId, viewerId) {
  const author = authService.findById(authorId);
  return profileService.toProfile(author, viewerId);
}

function toArticleView(row, viewerId) {
  const favState = favoriteService.getFavoriteState(row.id, viewerId);
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    body: row.body,
    tagList: row.tagList.slice(),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    favorited: favState.favorited,
    favoritesCount: favState.favoritesCount,
    author: toProfileView(row.authorId, viewerId),
  };
}

function toArticleSummary(row, viewerId) {
  const { body, ...summary } = toArticleView(row, viewerId);
  return summary;
}

function requireArticleBySlug(slug) {
  const row = articleRepo.findBySlug(slug);
  if (!row) throw new NotFoundError('article');
  return row;
}

function validateFields(changes, errors) {
  if (hasOwn(changes, 'title') && isBlank(changes.title)) errors.title = ["can't be blank"];
  if (hasOwn(changes, 'description') && isBlank(changes.description)) errors.description = ["can't be blank"];
  if (hasOwn(changes, 'body') && isBlank(changes.body)) errors.body = ["can't be blank"];
}

function createArticle(authorId, input) {
  const errors = {};
  if (isBlank(input.title)) errors.title = ["can't be blank"];
  if (isBlank(input.description)) errors.description = ["can't be blank"];
  if (isBlank(input.body)) errors.body = ["can't be blank"];
  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  const tagList = Array.isArray(input.tagList) ? input.tagList : [];
  const slug = generateUniqueSlug(input.title, articleRepo.slugExists);
  const row = articleRepo.create({
    slug,
    title: input.title,
    description: input.description,
    body: input.body,
    tagList,
    authorId,
  });
  return toArticleView(row, authorId);
}

function getArticle(slug, viewerId) {
  const row = requireArticleBySlug(slug);
  return toArticleView(row, viewerId);
}

function getRawBySlug(slug) {
  return requireArticleBySlug(slug);
}

function listArticles({ tag, author, favorited, limit = 20, offset = 0, viewerId }) {
  let rows = articleRepo.listAll();

  if (tag) {
    rows = rows.filter((r) => r.tagList.includes(tag));
  }
  if (author) {
    const authorUser = authService.findByUsername(author);
    rows = authorUser ? rows.filter((r) => r.authorId === authorUser.id) : [];
  }
  if (favorited) {
    const favUser = authService.findByUsername(favorited);
    if (favUser) {
      const favoritedIds = new Set(favoriteService.articlesFavoritedBy(favUser.id));
      rows = rows.filter((r) => favoritedIds.has(r.id));
    } else {
      rows = [];
    }
  }

  rows = rows.slice().sort((a, b) => b.id - a.id);
  const total = rows.length;
  const page = rows.slice(offset, offset + limit);
  return {
    articles: page.map((r) => toArticleSummary(r, viewerId)),
    articlesCount: total,
  };
}

function feed({ viewerId, limit = 20, offset = 0 }) {
  const followeeIds = new Set(profileService.followeesOf(viewerId));
  const rows = articleRepo
    .listAll()
    .filter((r) => followeeIds.has(r.authorId))
    .sort((a, b) => b.id - a.id);
  const total = rows.length;
  const page = rows.slice(offset, offset + limit);
  return {
    articles: page.map((r) => toArticleSummary(r, viewerId)),
    articlesCount: total,
  };
}

function updateArticle(slug, changes, callerId) {
  const row = requireArticleBySlug(slug);
  if (row.authorId !== callerId) throw new ForbiddenError('article');

  const errors = {};
  validateFields(changes, errors);
  let tagList;
  if (hasOwn(changes, 'tagList')) {
    if (changes.tagList === null || !Array.isArray(changes.tagList)) {
      errors.tagList = ["can't be null"];
    } else {
      tagList = changes.tagList;
    }
  }
  if (Object.keys(errors).length > 0) throw new ValidationError(errors);

  const fields = {};
  if (hasOwn(changes, 'title') && !isBlank(changes.title)) fields.title = changes.title;
  if (hasOwn(changes, 'description') && !isBlank(changes.description)) fields.description = changes.description;
  if (hasOwn(changes, 'body') && !isBlank(changes.body)) fields.body = changes.body;
  if (tagList !== undefined) fields.tagList = tagList;

  if (fields.title !== undefined && fields.title !== row.title) {
    fields.slug = generateUniqueSlug(fields.title, (s) => s !== row.slug && articleRepo.slugExists(s));
  }

  transaction(() => {
    revisionStore.recordPreUpdateSnapshot(row.id, {
      title: row.title,
      description: row.description,
      body: row.body,
    });
    articleRepo.update(row.id, fields);
  });

  const updated = articleRepo.findById(row.id);
  return toArticleView(updated, callerId);
}

function deleteArticle(slug, callerId) {
  const row = requireArticleBySlug(slug);
  if (row.authorId !== callerId) throw new ForbiddenError('article');

  transaction(() => {
    if (commentService) commentService.removeAllForArticle(row.id);
    revisionStore.removeAllForArticle(row.id);
    articleRepo.remove(row.id);
  });
}

function listRevisions(slug, callerId) {
  const row = requireArticleBySlug(slug);
  if (row.authorId !== callerId) throw new ForbiddenError('article');
  const revisions = revisionStore.listRevisions(row.id);
  return { revisions, revisionCount: revisions.length };
}

module.exports = {
  setCommentService,
  createArticle,
  getArticle,
  getRawBySlug,
  listArticles,
  feed,
  updateArticle,
  deleteArticle,
  listRevisions,
  toArticleView,
};
