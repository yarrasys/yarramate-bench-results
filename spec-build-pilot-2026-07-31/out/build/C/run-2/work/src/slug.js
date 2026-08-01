// Slug helper used only by ArticlesComponent.

const crypto = require('crypto');

function slugify(title) {
  const base = String(title)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'article';
}

function uniqueSlug(title, exists) {
  const base = slugify(title);
  let slug = base;
  while (exists(slug)) {
    slug = `${base}-${crypto.randomBytes(3).toString('hex')}`;
  }
  return slug;
}

exports.slugify = slugify;
exports.uniqueSlug = uniqueSlug;
