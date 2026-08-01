// Tags Service. Lists the distinct tags in use. Holds no store of its own;
// derives the list from Articles Service on every call.
const articlesService = require('./articlesService');

function listTags() {
  return articlesService.listTagsInUse();
}

module.exports = { listTags };
