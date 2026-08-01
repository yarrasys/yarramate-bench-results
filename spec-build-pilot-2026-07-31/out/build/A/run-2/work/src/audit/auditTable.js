// D2's route -> action/resourceType table, verbatim, in one file so it can
// be audited against the spec table directly. Keyed by route name (set on
// each route registration in src/router.js), not by re-parsing the path.
const AUDIT_TABLE = {
  CreateArticle: {
    action: 'create',
    resourceType: 'article',
    resourceIdFrom: (params, body) => body?.article?.slug,
  },
  UpdateArticle: {
    action: 'update',
    resourceType: 'article',
    resourceIdFrom: (params, body) => body?.article?.slug ?? params.slug,
  },
  DeleteArticle: {
    action: 'delete',
    resourceType: 'article',
    resourceIdFrom: (params) => params.slug,
  },
  CreateArticleFavorite: {
    action: 'favorite',
    resourceType: 'article',
    resourceIdFrom: (params, body) => body?.article?.slug ?? params.slug,
  },
  DeleteArticleFavorite: {
    action: 'unfavorite',
    resourceType: 'article',
    resourceIdFrom: (params, body) => body?.article?.slug ?? params.slug,
  },
  CreateArticleComment: {
    action: 'create',
    resourceType: 'comment',
    resourceIdFrom: (params, body) => String(body?.comment?.id),
  },
  DeleteArticleComment: {
    action: 'delete',
    resourceType: 'comment',
    resourceIdFrom: (params) => String(params.id),
  },
  FollowUserByUsername: {
    action: 'follow',
    resourceType: 'profile',
    resourceIdFrom: (params) => params.username,
  },
  UnfollowUserByUsername: {
    action: 'unfollow',
    resourceType: 'profile',
    resourceIdFrom: (params) => params.username,
  },
  UpdateCurrentUser: {
    action: 'update',
    resourceType: 'user',
    resourceIdFrom: (params, body) => body?.user?.username,
  },
};

module.exports = AUDIT_TABLE;
