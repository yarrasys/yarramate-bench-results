'use strict';

// Profile Service — owns profile lookup and the follow/unfollow relationship
// between users (the "Follow relationship" data object; see DEVIATIONS.md
// for why it lives here rather than in the Auth Service). Reads "User
// account" only through the Auth Service's read-only accessors.

const { fail } = require('../shared/errors');
const authService = require('../auth-service');

const followsByFollower = new Map(); // followerId -> Set<followeeId>

function isFollowing(followerId, followeeId) {
  if (!followerId || !followeeId) return false;
  const set = followsByFollower.get(followerId);
  return !!set && set.has(followeeId);
}

function toProfile(publicUser, viewerId) {
  return {
    username: publicUser.username,
    bio: publicUser.bio,
    image: publicUser.image,
    following: isFollowing(viewerId, publicUser.id),
  };
}

function getProfile(username, viewerId) {
  const user = authService.getPublicUserByUsername(username);
  if (!user) fail(404, 'profile', 'not found');
  return toProfile(user, viewerId);
}

function follow(username, viewerId) {
  const user = authService.getPublicUserByUsername(username);
  if (!user) fail(404, 'profile', 'not found');
  if (!followsByFollower.has(viewerId)) followsByFollower.set(viewerId, new Set());
  followsByFollower.get(viewerId).add(user.id);
  return toProfile(user, viewerId);
}

function unfollow(username, viewerId) {
  const user = authService.getPublicUserByUsername(username);
  if (!user) fail(404, 'profile', 'not found');
  followsByFollower.get(viewerId)?.delete(user.id);
  return toProfile(user, viewerId);
}

function getFolloweeIds(userId) {
  return Array.from(followsByFollower.get(userId) || []);
}

// Used by Article/Comment Service to embed an author profile without
// touching the User account store directly.
function toProfileById(userId, viewerId) {
  const user = authService.getPublicUser(userId);
  return user ? toProfile(user, viewerId) : null;
}

module.exports = { getProfile, follow, unfollow, getFolloweeIds, toProfileById };
