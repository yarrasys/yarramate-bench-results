const articleRepo = require('../persistence/articleRepo');

// Tag Service: derives the global tag list from article tags at read time.
// No writable state of its own.

function listTags() {
  const tags = new Set();
  for (const article of articleRepo.listAll()) {
    for (const tag of article.tagList) tags.add(tag);
  }
  return Array.from(tags).sort();
}

module.exports = { listTags };
