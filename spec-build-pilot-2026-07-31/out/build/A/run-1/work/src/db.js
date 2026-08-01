'use strict';

// The Database: in-memory tables backing the Persistence Layer (repositories).
// Per the design's "Document-store note", an in-memory/document-style store is
// an accepted equivalent to a relational engine for this deployment (see
// DEVIATIONS.md) - the table shapes below mirror the Data model 1:1.

module.exports = {
  users: new Map(), // id -> { id, username, email, passwordHash, bio, image, createdAt, updatedAt }
  usernameIndex: new Map(), // username -> id
  emailIndex: new Map(), // email -> id

  articles: new Map(), // id -> { id, slug, title, description, body, authorId, createdAt, updatedAt }
  slugIndex: new Map(), // slug -> id

  articleTags: new Map(), // articleId -> string[] (ordered, as inserted)

  comments: new Map(), // id -> { id, articleId, authorId, body, createdAt, updatedAt }

  favorites: new Set(), // `${userId}:${articleId}`

  follows: new Set(), // `${followerId}:${followeeId}`

  revisions: new Map(), // articleId -> [{ title, description, body, revisedAt }] (chronological, oldest first)

  auditLog: [], // [{ id, userId, action, resourceType, resourceId, createdAt }] append-only

  seq: {
    user: 0,
    article: 0,
    comment: 0,
    audit: 0,
  },
};
