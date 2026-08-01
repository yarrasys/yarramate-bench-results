'use strict';

// Tags Service — lists the distinct tags in use. Holds no store of its
// own; derives the list from Articles Service on every call.

const articlesService = require('./articlesService');

function list() {
  return articlesService.allTags();
}

module.exports = { list };
