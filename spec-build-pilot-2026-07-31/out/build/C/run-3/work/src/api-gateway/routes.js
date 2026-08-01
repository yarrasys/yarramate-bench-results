'use strict';

// The D2 action/resourceType/resourceId triple, looked up per endpoint here
// at the Gateway (never inferred generically, never computed by a domain
// service) so that no domain service reimplements the audit concern.

const { fail } = require('../shared/errors');
const authService = require('../auth-service');
const profileService = require('../profile-service');
const articleService = require('../article-service');
const commentService = require('../comment-service');
const revisionService = require('../revision-service');
const auditLogService = require('../audit-log-service');
const { Router } = require('./router');

function parsePaging(query) {
  let limit = parseInt(query.get('limit'), 10);
  let offset = parseInt(query.get('offset'), 10);
  if (!Number.isFinite(limit) || limit < 0) limit = 20;
  if (!Number.isFinite(offset) || offset < 0) offset = 0;
  return { limit, offset };
}

const router = new Router();

// --- Authentication API ---
router.add('POST', '/api/users', {
  auth: 'none',
  handler: (ctx) => ({ status: 201, body: { user: authService.register(ctx.body.user) } }),
});
router.add('POST', '/api/users/login', {
  auth: 'none',
  handler: (ctx) => ({ status: 200, body: { user: authService.login(ctx.body.user) } }),
});
router.add('GET', '/api/user', {
  auth: 'required',
  handler: (ctx) => ({ status: 200, body: { user: authService.getCurrentUser(ctx.user.id) } }),
});
router.add('PUT', '/api/user', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({
    status: 200,
    body: { user: authService.updateCurrentUser(ctx.user.id, ctx.body.user || {}) },
  }),
  audit: (ctx, result) => ({ action: 'update', resourceType: 'user', resourceId: result.body.user.username }),
});

// --- Articles API (feed/tags/revisions registered before the :slug catch-alls) ---
router.add('GET', '/api/articles/feed', {
  auth: 'required',
  handler: (ctx) => ({ status: 200, body: articleService.feed(parsePaging(ctx.query), ctx.user.id) }),
});
router.add('GET', '/api/articles', {
  auth: 'optional',
  handler: (ctx) => ({
    status: 200,
    body: articleService.listArticles(
      {
        tag: ctx.query.get('tag') || undefined,
        author: ctx.query.get('author') || undefined,
        favorited: ctx.query.get('favorited') || undefined,
        ...parsePaging(ctx.query),
      },
      ctx.user && ctx.user.id
    ),
  }),
});
router.add('POST', '/api/articles', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({ status: 201, body: { article: articleService.create(ctx.body.article, ctx.user.id) } }),
  audit: (ctx, result) => ({ action: 'create', resourceType: 'article', resourceId: result.body.article.slug }),
});

router.add('GET', '/api/articles/:slug/revisions', {
  auth: 'required',
  handler: (ctx) => {
    const authorId = articleService.getArticleAuthorId(ctx.params.slug);
    if (authorId !== ctx.user.id) fail(403, 'article', 'forbidden');
    return { status: 200, body: revisionService.list(ctx.params.slug) };
  },
});

router.add('GET', '/api/articles/:slug/comments', {
  auth: 'optional',
  handler: (ctx) => ({
    status: 200,
    body: { comments: commentService.list(ctx.params.slug, ctx.user && ctx.user.id) },
  }),
});
router.add('POST', '/api/articles/:slug/comments', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({
    status: 201,
    body: { comment: commentService.create(ctx.params.slug, ctx.body.comment, ctx.user.id) },
  }),
  audit: (ctx, result) => ({ action: 'create', resourceType: 'comment', resourceId: result.body.comment.id }),
});
router.add('DELETE', '/api/articles/:slug/comments/:id', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => {
    commentService.remove(ctx.params.slug, Number(ctx.params.id), ctx.user.id);
    return { status: 204, body: null };
  },
  audit: (ctx) => ({ action: 'delete', resourceType: 'comment', resourceId: Number(ctx.params.id) }),
});

router.add('POST', '/api/articles/:slug/favorite', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({ status: 200, body: { article: articleService.favorite(ctx.params.slug, ctx.user.id) } }),
  audit: (ctx) => ({ action: 'favorite', resourceType: 'article', resourceId: ctx.params.slug }),
});
router.add('DELETE', '/api/articles/:slug/favorite', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({ status: 200, body: { article: articleService.unfavorite(ctx.params.slug, ctx.user.id) } }),
  audit: (ctx) => ({ action: 'unfavorite', resourceType: 'article', resourceId: ctx.params.slug }),
});

router.add('GET', '/api/articles/:slug', {
  auth: 'optional',
  handler: (ctx) => ({
    status: 200,
    body: { article: articleService.get(ctx.params.slug, ctx.user && ctx.user.id) },
  }),
});
router.add('PUT', '/api/articles/:slug', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({
    status: 200,
    body: { article: articleService.update(ctx.params.slug, ctx.body.article || {}, ctx.user.id) },
  }),
  audit: (ctx) => ({ action: 'update', resourceType: 'article', resourceId: ctx.params.slug }),
});
router.add('DELETE', '/api/articles/:slug', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => {
    articleService.remove(ctx.params.slug, ctx.user.id);
    return { status: 204, body: null };
  },
  audit: (ctx) => ({ action: 'delete', resourceType: 'article', resourceId: ctx.params.slug }),
});

// --- Profiles API ---
router.add('GET', '/api/profiles/:username', {
  auth: 'optional',
  handler: (ctx) => ({
    status: 200,
    body: { profile: profileService.getProfile(ctx.params.username, ctx.user && ctx.user.id) },
  }),
});
router.add('POST', '/api/profiles/:username/follow', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({
    status: 200,
    body: { profile: profileService.follow(ctx.params.username, ctx.user.id) },
  }),
  audit: (ctx) => ({ action: 'follow', resourceType: 'profile', resourceId: ctx.params.username }),
});
router.add('DELETE', '/api/profiles/:username/follow', {
  auth: 'required',
  mutating: true,
  handler: (ctx) => ({
    status: 200,
    body: { profile: profileService.unfollow(ctx.params.username, ctx.user.id) },
  }),
  audit: (ctx) => ({ action: 'unfollow', resourceType: 'profile', resourceId: ctx.params.username }),
});

// --- Tags ---
router.add('GET', '/api/tags', {
  auth: 'none',
  handler: () => ({ status: 200, body: { tags: articleService.listTags() } }),
});

// --- Audit Log API ---
router.add('GET', '/api/audit', {
  auth: 'required',
  handler: (ctx) => {
    const { limit, offset } = parsePaging(ctx.query);
    return { status: 200, body: auditLogService.list(ctx.user.id, limit, offset) };
  },
});

module.exports = { router };
