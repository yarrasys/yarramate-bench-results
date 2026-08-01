const crypto = require('crypto');

function slugify(title) {
  const base = String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'article';
}

// Derives a URL slug from a title and resolves collisions with a short
// random disambiguator, used only by Article Service.
function generateUniqueSlug(title, slugExists) {
  const base = slugify(title);
  if (!slugExists(base)) return base;
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = `${base}-${crypto.randomBytes(3).toString('hex')}`;
    if (!slugExists(candidate)) return candidate;
  }
  throw new Error('unable to generate unique slug');
}

module.exports = { slugify, generateUniqueSlug };
