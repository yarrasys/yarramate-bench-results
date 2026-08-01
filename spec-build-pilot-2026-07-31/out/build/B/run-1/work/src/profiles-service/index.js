'use strict';

const { ApiError } = require('../api-gateway/errors');
const identityService = require('../identity-service');
const auditLogService = require('../audit-log-service');

// Profiles Service: public profile lookup and the follow/unfollow
// relationship between users. Owns the "Follow" edge; depends on Identity
// Service's account fields (username, bio, image) to render a profile.
const followsByFollower = new Map(); // followerId -> Set<followeeId>

function isFollowing(viewerId, targetId) {
  if (!viewerId) return false;
  const set = followsByFollower.get(viewerId);
  return !!set && set.has(targetId);
}

function getFollowedIds(userId) {
  return Array.from(followsByFollower.get(userId) || []);
}

function renderProfileById(userId, viewerId) {
  const account = identityService.getById(userId);
  return {
    username: account.username,
    bio: account.bio,
    image: account.image,
    following: isFollowing(viewerId, userId),
  };
}

function requireAccount(username) {
  const account = identityService.getByUsername(username);
  if (!account) throw new ApiError(404, { profile: ['not found'] });
  return account;
}

function getProfile(username, viewerId) {
  const account = requireAccount(username);
  return { profile: renderProfileById(account.id, viewerId) };
}

function follow(username, actor) {
  const account = requireAccount(username);
  const set = followsByFollower.get(actor.id) || new Set();
  set.add(account.id);
  followsByFollower.set(actor.id, set);

  auditLogService.recordAuditEntry(actor.id, 'follow', 'profile', username);
  return { profile: renderProfileById(account.id, actor.id) };
}

function unfollow(username, actor) {
  const account = requireAccount(username);
  const set = followsByFollower.get(actor.id);
  if (set) set.delete(account.id);

  auditLogService.recordAuditEntry(actor.id, 'unfollow', 'profile', username);
  return { profile: renderProfileById(account.id, actor.id) };
}

module.exports = {
  getProfile,
  follow,
  unfollow,
  isFollowing,
  getFollowedIds,
  renderProfileById,
};
