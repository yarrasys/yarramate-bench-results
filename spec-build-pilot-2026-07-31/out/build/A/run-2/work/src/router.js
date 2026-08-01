const authService = require('./services/authService');
const userService = require('./services/userService');
const profileService = require('./services/profileService');
const articleService = require('./services/articleService');
const commentService = require('./services/commentService');
const favoriteService = require('./services/favoriteService');
const tagService = require('./services/tagService');
const auditLogService = require('./services/auditLogService');
const { NotFoundError } = require('./errors/domainErrors');

// HTTP Router: maps each openapi.yml path/method pair to a handler; owns
// path/query parameter parsing and response serialization, nothing else.
// Auth and business-rule decisions live in the middleware/services it
// dispatches to.

function segments(path) {
  return path.split('/').filter(Boolean);
}

function parseIntParam(value, fallback) {
  if (value === undefined) return fallback;
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
}

// Order matters: literal segments (e.g. "feed") must be registered before
// the dynamic route they'd otherwise be swallowed by (e.g. ":slug").
const routes = [
  {
    method: 'POST',
    path: '/api/users/login',
    name: 'Login',
    requiresAuth: false,
    handler: (ctx) => {
      const { user, token } = authService.login(ctx.body.user || {});
      return { status: 200, body: { user: userService.toUserResponse(user, token) } };
    },
  },
  {
    method: 'POST',
    path: '/api/users',
    name: 'CreateUser',
    requiresAuth: false,
    handler: (ctx) => {
      const { user, token } = authService.register(ctx.body.user || {});
      return { status: 201, body: { user: userService.toUserResponse(user, token) } };
    },
  },
  {
    method: 'GET',
    path: '/api/user',
    name: 'GetCurrentUser',
    requiresAuth: true,
    handler: (ctx) => ({ status: 200, body: { user: userService.getCurrentUser(ctx.userId, ctx.token) } }),
  },
  {
    method: 'PUT',
    path: '/api/user',
    name: 'UpdateCurrentUser',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 200,
      body: { user: userService.updateCurrentUser(ctx.userId, ctx.body.user || {}) },
    }),
  },
  {
    method: 'GET',
    path: '/api/profiles/:username',
    name: 'GetProfileByUsername',
    requiresAuth: false,
    handler: (ctx) => ({
      status: 200,
      body: { profile: profileService.getProfile(ctx.params.username, ctx.userId) },
    }),
  },
  {
    method: 'POST',
    path: '/api/profiles/:username/follow',
    name: 'FollowUserByUsername',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 200,
      body: { profile: profileService.follow(ctx.params.username, ctx.userId) },
    }),
  },
  {
    method: 'DELETE',
    path: '/api/profiles/:username/follow',
    name: 'UnfollowUserByUsername',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 200,
      body: { profile: profileService.unfollow(ctx.params.username, ctx.userId) },
    }),
  },
  {
    method: 'GET',
    path: '/api/articles/feed',
    name: 'GetArticlesFeed',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 200,
      body: articleService.feed({
        viewerId: ctx.userId,
        limit: parseIntParam(ctx.query.limit, 20),
        offset: parseIntParam(ctx.query.offset, 0),
      }),
    }),
  },
  {
    method: 'GET',
    path: '/api/articles',
    name: 'GetArticles',
    requiresAuth: false,
    handler: (ctx) => ({
      status: 200,
      body: articleService.listArticles({
        tag: ctx.query.tag,
        author: ctx.query.author,
        favorited: ctx.query.favorited,
        limit: parseIntParam(ctx.query.limit, 20),
        offset: parseIntParam(ctx.query.offset, 0),
        viewerId: ctx.userId,
      }),
    }),
  },
  {
    method: 'POST',
    path: '/api/articles',
    name: 'CreateArticle',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 201,
      body: { article: articleService.createArticle(ctx.userId, ctx.body.article || {}) },
    }),
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/revisions',
    name: 'GetArticleRevisions',
    requiresAuth: true,
    handler: (ctx) => ({ status: 200, body: articleService.listRevisions(ctx.params.slug, ctx.userId) }),
  },
  {
    method: 'GET',
    path: '/api/articles/:slug',
    name: 'GetArticle',
    requiresAuth: false,
    handler: (ctx) => ({ status: 200, body: { article: articleService.getArticle(ctx.params.slug, ctx.userId) } }),
  },
  {
    method: 'PUT',
    path: '/api/articles/:slug',
    name: 'UpdateArticle',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 200,
      body: { article: articleService.updateArticle(ctx.params.slug, ctx.body.article || {}, ctx.userId) },
    }),
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug',
    name: 'DeleteArticle',
    requiresAuth: true,
    handler: (ctx) => {
      articleService.deleteArticle(ctx.params.slug, ctx.userId);
      return { status: 204, body: null };
    },
  },
  {
    method: 'GET',
    path: '/api/articles/:slug/comments',
    name: 'GetArticleComments',
    requiresAuth: false,
    handler: (ctx) => ({
      status: 200,
      body: { comments: commentService.listComments(ctx.params.slug, ctx.userId) },
    }),
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/comments',
    name: 'CreateArticleComment',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 201,
      body: { comment: commentService.createComment(ctx.params.slug, ctx.userId, ctx.body.comment || {}) },
    }),
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/comments/:id',
    name: 'DeleteArticleComment',
    requiresAuth: true,
    handler: (ctx) => {
      const id = parseIntParam(ctx.params.id, null);
      if (id == null) throw new NotFoundError('comment');
      commentService.deleteComment(ctx.params.slug, id, ctx.userId);
      return { status: 204, body: null };
    },
  },
  {
    method: 'POST',
    path: '/api/articles/:slug/favorite',
    name: 'CreateArticleFavorite',
    requiresAuth: true,
    handler: (ctx) => {
      const article = articleService.getRawBySlug(ctx.params.slug);
      favoriteService.favorite(article.id, ctx.userId);
      return { status: 200, body: { article: articleService.getArticle(ctx.params.slug, ctx.userId) } };
    },
  },
  {
    method: 'DELETE',
    path: '/api/articles/:slug/favorite',
    name: 'DeleteArticleFavorite',
    requiresAuth: true,
    handler: (ctx) => {
      const article = articleService.getRawBySlug(ctx.params.slug);
      favoriteService.unfavorite(article.id, ctx.userId);
      return { status: 200, body: { article: articleService.getArticle(ctx.params.slug, ctx.userId) } };
    },
  },
  {
    method: 'GET',
    path: '/api/tags',
    name: 'GetTags',
    requiresAuth: false,
    handler: () => ({ status: 200, body: { tags: tagService.listTags() } }),
  },
  {
    method: 'GET',
    path: '/api/audit',
    name: 'GetAudit',
    requiresAuth: true,
    handler: (ctx) => ({
      status: 200,
      body: auditLogService.listForActor(ctx.userId, {
        limit: parseIntParam(ctx.query.limit, 20),
        offset: parseIntParam(ctx.query.offset, 0),
      }),
    }),
  },
].map((route) => ({ ...route, segments: segments(route.path) }));

function matchRoute(method, pathname) {
  const requestSegments = segments(pathname);
  for (const route of routes) {
    if (route.method !== method) continue;
    if (route.segments.length !== requestSegments.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < route.segments.length; i++) {
      const routeSeg = route.segments[i];
      const reqSeg = requestSegments[i];
      if (routeSeg.startsWith(':')) {
        params[routeSeg.slice(1)] = decodeURIComponent(reqSeg);
      } else if (routeSeg !== reqSeg) {
        ok = false;
        break;
      }
    }
    if (ok) return { route, params };
  }
  return null;
}

module.exports = { matchRoute };
