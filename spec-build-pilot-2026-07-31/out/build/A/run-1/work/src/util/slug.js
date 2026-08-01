'use strict';

const articleRepository = require('../repositories/articleRepository');

function slugify(title) {
  const base = String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'article';
}

function randomSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

function uniqueSlugFor(title) {
  const base = slugify(title);
  let slug = base;
  while (articleRepository.slugExists(slug)) {
    slug = `${base}-${randomSuffix()}`;
  }
  return slug;
}

module.exports = { slugify, uniqueSlugFor };
