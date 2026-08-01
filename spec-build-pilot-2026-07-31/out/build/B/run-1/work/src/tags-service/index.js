'use strict';

const articlesService = require('../articles-service');

// Tags Service: lists the distinct tags in use. Holds no store of its own;
// derives the list from Articles Service on every call.
function getTags() {
  const tags = new Set();
  for (const article of articlesService.all()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return { tags: Array.from(tags).sort() };
}

module.exports = { getTags };
