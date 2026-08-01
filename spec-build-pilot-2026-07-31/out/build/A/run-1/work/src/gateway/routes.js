'use strict';

// HTTP Gateway route table. `auth` is 'required' | 'optional' | 'none'.
// `mutating: true` marks routes subject to the Rate Limiter (D1) - only
// POST/PUT/DELETE routes reached by an authenticated user.
// Order matters: more specific literal segments (e.g. 'articles/feed') must
// be listed before a same-length dynamic segment (e.g. 'articles/:slug') so
// the first full match wins.

const h = require('./handlers');

module.exports = [
  { method: 'POST', path: ['users'], auth: 'none', handler: h.register },
  { method: 'POST', path: ['users', 'login'], auth: 'none', handler: h.login },

  { method: 'GET', path: ['user'], auth: 'required', handler: h.getCurrentUser },
  { method: 'PUT', path: ['user'], auth: 'required', mutating: true, handler: h.updateCurrentUser },

  { method: 'GET', path: ['profiles', ':username'], auth: 'optional', handler: h.getProfile },
  { method: 'POST', path: ['profiles', ':username', 'follow'], auth: 'required', mutating: true, handler: h.followUser },
  { method: 'DELETE', path: ['profiles', ':username', 'follow'], auth: 'required', mutating: true, handler: h.unfollowUser },

  { method: 'GET', path: ['articles', 'feed'], auth: 'required', handler: h.getFeed },
  { method: 'GET', path: ['articles'], auth: 'optional', handler: h.listArticles },
  { method: 'POST', path: ['articles'], auth: 'required', mutating: true, handler: h.createArticle },

  { method: 'GET', path: ['articles', ':slug', 'comments'], auth: 'optional', handler: h.listComments },
  { method: 'POST', path: ['articles', ':slug', 'comments'], auth: 'required', mutating: true, handler: h.createComment },
  { method: 'DELETE', path: ['articles', ':slug', 'comments', ':id'], auth: 'required', mutating: true, handler: h.deleteComment },

  { method: 'POST', path: ['articles', ':slug', 'favorite'], auth: 'required', mutating: true, handler: h.favoriteArticle },
  { method: 'DELETE', path: ['articles', ':slug', 'favorite'], auth: 'required', mutating: true, handler: h.unfavoriteArticle },

  { method: 'GET', path: ['articles', ':slug', 'revisions'], auth: 'required', handler: h.getRevisions },

  { method: 'GET', path: ['articles', ':slug'], auth: 'optional', handler: h.getArticle },
  { method: 'PUT', path: ['articles', ':slug'], auth: 'required', mutating: true, handler: h.updateArticle },
  { method: 'DELETE', path: ['articles', ':slug'], auth: 'required', mutating: true, handler: h.deleteArticle },

  { method: 'GET', path: ['tags'], auth: 'none', handler: h.getTags },

  { method: 'GET', path: ['audit'], auth: 'required', handler: h.getAudit },
];
