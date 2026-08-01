'use strict';

// Persistence Layer for the favorites join table. Owned exclusively by
// Favorite Service.

const db = require('../db');

function key(userId, articleId) {
  return `${userId}:${articleId}`;
}

function add(userId, articleId) {
  db.favorites.add(key(userId, articleId));
}

function remove(userId, articleId) {
  db.favorites.delete(key(userId, articleId));
}

function has(userId, articleId) {
  return db.favorites.has(key(userId, articleId));
}

function countForArticle(articleId) {
  const suffix = `:${articleId}`;
  let count = 0;
  for (const entry of db.favorites) {
    if (entry.endsWith(suffix)) count++;
  }
  return count;
}

function articleIdsFavoritedBy(userId) {
  const prefix = `${userId}:`;
  const result = [];
  for (const entry of db.favorites) {
    if (entry.startsWith(prefix)) result.push(Number(entry.slice(prefix.length)));
  }
  return result;
}

function removeAllForArticle(articleId) {
  const suffix = `:${articleId}`;
  for (const entry of Array.from(db.favorites)) {
    if (entry.endsWith(suffix)) db.favorites.delete(entry);
  }
}

module.exports = { add, remove, has, countForArticle, articleIdsFavoritedBy, removeAllForArticle };
