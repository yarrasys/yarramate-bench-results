'use strict';

const crypto = require('node:crypto');

// Duplicate titles must produce distinct slugs (see errors_articles.hurl),
// so every slug gets a short random suffix regardless of title collisions.
function slugify(title) {
  const base = title
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'article';
  const suffix = crypto.randomBytes(4).toString('hex');
  return `${base}-${suffix}`;
}

module.exports = { slugify };
