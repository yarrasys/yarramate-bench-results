const crypto = require('crypto');

function slugify(title) {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'article';
}

function uniqueSlug(title) {
  return `${slugify(title)}-${crypto.randomBytes(4).toString('hex')}`;
}

module.exports = { slugify, uniqueSlug };
