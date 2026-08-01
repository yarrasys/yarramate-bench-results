'use strict';

// Profiles Service — public profile lookup and the follow/unfollow
// relationship between users. Owns the Follow edge; depends on Identity
// Service's account fields (username, bio, image) to render a profile.

const identityService = require('./identityService');
const auditLogService = require('./auditLogService');
const { notFound } = require('../lib/apiError');

// Follow store: followerId -> Set<followeeId>
const followsByFollower = new Map();

function isFollowing(followerId, followeeId) {
  if (!followerId) return false;
  const set = followsByFollower.get(followerId);
  return !!set && set.has(followeeId);
}

function getFolloweeIds(followerId) {
  const set = followsByFollower.get(followerId);
  return set ? Array.from(set) : [];
}

function buildProfile(userId, viewerId) {
  const user = identityService.getByIdOrThrow(userId);
  return {
    username: user.username,
    bio: user.bio,
    image: user.image,
    following: isFollowing(viewerId, user.id),
  };
}

function resolveUserIdByUsername(username) {
  const user = identityService.findByUsername(username);
  return user ? user.id : null;
}

function getProfile(username, viewerId) {
  const user = identityService.findByUsername(username);
  if (!user) throw notFound('profile');
  return buildProfile(user.id, viewerId);
}

function follow(followerId, username) {
  const target = identityService.findByUsername(username);
  if (!target) throw notFound('profile');
  if (!followsByFollower.has(followerId)) followsByFollower.set(followerId, new Set());
  followsByFollower.get(followerId).add(target.id);
  auditLogService.record(followerId, 'follow', 'profile', username);
  return buildProfile(target.id, followerId);
}

function unfollow(followerId, username) {
  const target = identityService.findByUsername(username);
  if (!target) throw notFound('profile');
  const set = followsByFollower.get(followerId);
  if (set) set.delete(target.id);
  auditLogService.record(followerId, 'unfollow', 'profile', username);
  return buildProfile(target.id, followerId);
}

module.exports = {
  buildProfile,
  resolveUserIdByUsername,
  getProfile,
  follow,
  unfollow,
  getFolloweeIds,
  isFollowing,
};
