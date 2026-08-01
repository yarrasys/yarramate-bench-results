'use strict';

// Persistence Layer (see handoff/DESIGN.md).
//
// In-memory tables standing in for "the schema, migrations, and
// query/repository code for every entity" - this is the only module that
// touches raw storage. Every other component reaches a table through the
// narrow accessor object exported here, and (per the design's ownership
// table) only the service that owns a table is expected to call its
// mutating methods; the Feed/Listing Query Layer is the sanctioned
// exception that reads several tables directly for cross-entity joins.

let userSeq = 1;
let articleSeq = 1;
let commentSeq = 1;
let revisionSeq = 1;
let auditSeq = 1;

const users = new Map(); // id -> user row
const usersByUsername = new Map(); // username -> id
const usersByEmail = new Map(); // email -> id

const usersTable = {
  create({ username, email, bio, image }) {
    const id = userSeq++;
    const row = {
      id,
      username,
      email,
      passwordHash: null,
      bio: bio === undefined ? null : bio,
      image: image === undefined ? null : image,
      createdAt: new Date().toISOString(),
    };
    users.set(id, row);
    usersByUsername.set(username, id);
    usersByEmail.set(email, id);
    return row;
  },
  getById(id) {
    return users.get(id) || null;
  },
  getByUsername(username) {
    const id = usersByUsername.get(username);
    return id === undefined ? null : users.get(id);
  },
  getByEmail(email) {
    const id = usersByEmail.get(email);
    return id === undefined ? null : users.get(id);
  },
  updateProfile(id, patch) {
    const row = users.get(id);
    if (!row) return null;
    if ('username' in patch) {
      usersByUsername.delete(row.username);
      row.username = patch.username;
      usersByUsername.set(row.username, id);
    }
    if ('email' in patch) {
      usersByEmail.delete(row.email);
      row.email = patch.email;
      usersByEmail.set(row.email, id);
    }
    if ('bio' in patch) row.bio = patch.bio;
    if ('image' in patch) row.image = patch.image;
    return row;
  },
  // Auth Service is the sole writer/reader of the password hash column.
  setPasswordHash(id, hash) {
    const row = users.get(id);
    if (!row) return;
    row.passwordHash = hash;
  },
  getPasswordHash(id) {
    const row = users.get(id);
    return row ? row.passwordHash : null;
  },
};

const follows = new Set(); // `${followerId}:${followeeId}`

const followsTable = {
  add(followerId, followeeId) {
    follows.add(`${followerId}:${followeeId}`);
  },
  remove(followerId, followeeId) {
    follows.delete(`${followerId}:${followeeId}`);
  },
  isFollowing(followerId, followeeId) {
    return follows.has(`${followerId}:${followeeId}`);
  },
  followeeIdsOf(followerId) {
    const prefix = `${followerId}:`;
    const result = [];
    for (const key of follows) {
      if (key.startsWith(prefix)) result.push(Number(key.slice(prefix.length)));
    }
    return result;
  },
};

const articles = new Map(); // id -> article row
const articlesBySlug = new Map(); // slug -> id
const articleTags = new Map(); // articleId -> ordered array of tag strings

const articlesTable = {
  create({ slug, title, description, body, authorId, tagList }) {
    const id = articleSeq++;
    const now = new Date().toISOString();
    const row = { id, slug, title, description, body, authorId, createdAt: now, updatedAt: now, seq: id };
    articles.set(id, row);
    articlesBySlug.set(slug, id);
    articleTags.set(id, dedupOrdered(tagList || []));
    return row;
  },
  getById(id) {
    return articles.get(id) || null;
  },
  getBySlug(slug) {
    const id = articlesBySlug.get(slug);
    return id === undefined ? null : articles.get(id);
  },
  rename(id, newSlug) {
    const row = articles.get(id);
    if (!row) return;
    articlesBySlug.delete(row.slug);
    row.slug = newSlug;
    articlesBySlug.set(newSlug, id);
  },
  update(id, patch) {
    const row = articles.get(id);
    if (!row) return null;
    if ('title' in patch) row.title = patch.title;
    if ('description' in patch) row.description = patch.description;
    if ('body' in patch) row.body = patch.body;
    row.updatedAt = new Date().toISOString();
    return row;
  },
  delete(id) {
    const row = articles.get(id);
    if (!row) return;
    articles.delete(id);
    articlesBySlug.delete(row.slug);
    articleTags.delete(id);
    // ArticleRevision has `article_id` FK ON DELETE CASCADE (see Data model
    // in handoff/DESIGN.md): the persistence layer enforces that cascade
    // itself, so Article Service's delete path doesn't have to.
    articleRevisionsTable.deleteAllForArticle(id);
  },
  all() {
    return Array.from(articles.values());
  },
  tagsOf(id) {
    return articleTags.get(id) || [];
  },
  setTags(id, tagList) {
    articleTags.set(id, dedupOrdered(tagList || []));
  },
  allTags() {
    const set = new Set();
    for (const tags of articleTags.values()) {
      for (const t of tags) set.add(t);
    }
    return Array.from(set);
  },
};

function dedupOrdered(list) {
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

const favorites = new Set(); // `${userId}:${articleId}`
const favoritesByArticleCount = new Map(); // articleId -> count

const favoritesTable = {
  add(userId, articleId) {
    const key = `${userId}:${articleId}`;
    if (favorites.has(key)) return;
    favorites.add(key);
    favoritesByArticleCount.set(articleId, (favoritesByArticleCount.get(articleId) || 0) + 1);
  },
  remove(userId, articleId) {
    const key = `${userId}:${articleId}`;
    if (!favorites.has(key)) return;
    favorites.delete(key);
    favoritesByArticleCount.set(articleId, Math.max(0, (favoritesByArticleCount.get(articleId) || 0) - 1));
  },
  isFavorited(userId, articleId) {
    return userId != null && favorites.has(`${userId}:${articleId}`);
  },
  countFor(articleId) {
    return favoritesByArticleCount.get(articleId) || 0;
  },
  articleIdsFavoritedBy(userId) {
    const suffix = `:`;
    const result = [];
    for (const key of favorites) {
      const [uid, aid] = key.split(':');
      if (Number(uid) === userId) result.push(Number(aid));
    }
    return result;
  },
  deleteAllForArticle(articleId) {
    for (const key of Array.from(favorites)) {
      if (key.endsWith(`:${articleId}`)) favorites.delete(key);
    }
    favoritesByArticleCount.delete(articleId);
  },
};

const comments = new Map(); // id -> comment row
const commentsByArticle = new Map(); // articleId -> array of comment ids (insertion order)

const commentsTable = {
  create({ articleId, authorId, body }) {
    const id = commentSeq++;
    const now = new Date().toISOString();
    const row = { id, articleId, authorId, body, createdAt: now, updatedAt: now };
    comments.set(id, row);
    if (!commentsByArticle.has(articleId)) commentsByArticle.set(articleId, []);
    commentsByArticle.get(articleId).push(id);
    return row;
  },
  getById(id) {
    return comments.get(id) || null;
  },
  delete(id) {
    const row = comments.get(id);
    if (!row) return;
    comments.delete(id);
    const list = commentsByArticle.get(row.articleId);
    if (list) {
      const idx = list.indexOf(id);
      if (idx !== -1) list.splice(idx, 1);
    }
  },
  listForArticle(articleId) {
    const ids = commentsByArticle.get(articleId) || [];
    return ids.map((id) => comments.get(id));
  },
  deleteAllForArticle(articleId) {
    const ids = commentsByArticle.get(articleId) || [];
    for (const id of ids) comments.delete(id);
    commentsByArticle.delete(articleId);
  },
};

const articleRevisions = []; // { id, articleId, title, description, body, revisedAt, seq }

const articleRevisionsTable = {
  create({ articleId, title, description, body }) {
    const id = revisionSeq++;
    const row = { id, articleId, title, description, body, revisedAt: new Date().toISOString(), seq: id };
    articleRevisions.push(row);
    return row;
  },
  listForArticle(articleId) {
    return articleRevisions
      .filter((r) => r.articleId === articleId)
      .sort((a, b) => b.seq - a.seq);
  },
  deleteAllForArticle(articleId) {
    for (let i = articleRevisions.length - 1; i >= 0; i--) {
      if (articleRevisions[i].articleId === articleId) articleRevisions.splice(i, 1);
    }
  },
};

const auditLog = []; // { id, userId, action, resourceType, resourceId, createdAt, seq }

const auditLogTable = {
  append({ userId, action, resourceType, resourceId }) {
    const id = auditSeq++;
    const row = { id, userId, action, resourceType, resourceId, createdAt: new Date().toISOString(), seq: id };
    auditLog.push(row);
    return row;
  },
  listForUser(userId, { limit, offset }) {
    const all = auditLog.filter((r) => r.userId === userId).sort((a, b) => b.seq - a.seq);
    return { total: all.length, page: all.slice(offset, offset + limit) };
  },
};

module.exports = {
  users: usersTable,
  follows: followsTable,
  articles: articlesTable,
  favorites: favoritesTable,
  comments: commentsTable,
  articleRevisions: articleRevisionsTable,
  auditLog: auditLogTable,
};
