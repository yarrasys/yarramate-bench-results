'use strict';

// Persistence Layer for the article_tags table (part of the article
// aggregate, owned by Article Service). Tag Service reads this table
// directly - it is a read-only projection over data it does not own.

const db = require('../db');

function setTags(articleId, tags) {
  db.articleTags.set(articleId, [...tags]);
}

function getTags(articleId) {
  return db.articleTags.get(articleId) || [];
}

function deleteTags(articleId) {
  db.articleTags.delete(articleId);
}

function allDistinctTags() {
  const seen = new Set();
  const ordered = [];
  for (const tags of db.articleTags.values()) {
    for (const tag of tags) {
      if (!seen.has(tag)) {
        seen.add(tag);
        ordered.push(tag);
      }
    }
  }
  return ordered.sort((a, b) => a.localeCompare(b));
}

module.exports = { setTags, getTags, deleteTags, allDistinctTags };
