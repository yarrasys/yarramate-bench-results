'use strict';

const crypto = require('crypto');

function slugify(title) {
  const base =
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'article';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

module.exports = { slugify };
