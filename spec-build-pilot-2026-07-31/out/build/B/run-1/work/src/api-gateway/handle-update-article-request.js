'use strict';

const authMiddleware = require('../auth-middleware');
const rateLimiter = require('../rate-limiter');
const articlesService = require('../articles-service');

// Handle Update Article Request: the PUT /articles/:slug request lifecycle,
// named out explicitly because it is the one request every delta
// requirement touches — authentication, then the rate limit, then the
// update itself, then both the revision and the audit record (the latter
// two triggered from inside Articles Service's updateArticle).
//
// The same order (Auth Middleware, then Rate Limiter, then the owning
// domain service) is what API Gateway's generic dispatch below applies to
// every route; this function is that generic shape made explicit for the
// one request the delta calls out by name.
function handleUpdateArticleRequest(req, params, query, body) {
  const user = authMiddleware.authenticateRequest(req, true);
  rateLimiter.enforce(user.id, 'PUT');
  const article = (body && body.article) || {};
  return articlesService.updateArticle(params.slug, article, user);
}

module.exports = { handleUpdateArticleRequest };
