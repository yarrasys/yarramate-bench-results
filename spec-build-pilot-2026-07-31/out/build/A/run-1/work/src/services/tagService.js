'use strict';

// Tag Service: the distinct list of tags in use across all articles.
// Read-only over data Article Service owns.

const articleTagRepository = require('../repositories/articleTagRepository');

function listAllTags() {
  return articleTagRepository.allDistinctTags();
}

module.exports = { listAllTags };
