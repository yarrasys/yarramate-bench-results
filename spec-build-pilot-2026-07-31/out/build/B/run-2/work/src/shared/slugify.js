const crypto = require('crypto');

function slugify(title) {
  const base = title
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomBytes(4).toString('hex');
  return `${base || 'article'}-${suffix}`;
}

module.exports = { slugify };
