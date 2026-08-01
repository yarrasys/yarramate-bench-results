'use strict';

// Tag Service (see handoff/DESIGN.md).
// No owned table of its own; reads the `article_tags` associations that
// Article Service writes and aggregates them into the distinct tag list.

const persistence = require('../persistence');

function listTags() {
  return persistence.articles.allTags().sort();
}

module.exports = { listTags };
