const crypto = require('crypto');

const COMBINING_MARKS = new RegExp('[̀-ͯ]', 'g');

function slugify(title) {
  const base = String(title)
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'article';
}

function uniqueSlug(title, exists) {
  let slug;
  do {
    slug = `${slugify(title)}-${crypto.randomBytes(4).toString('hex')}`;
  } while (exists(slug));
  return slug;
}

module.exports = { slugify, uniqueSlug };
