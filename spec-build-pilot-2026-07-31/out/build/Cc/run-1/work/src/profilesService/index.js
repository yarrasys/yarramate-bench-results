// Profiles Service: public profile lookup and the follow/unfollow
// relationship between users. Owns the Follow edge; depends on Identity
// Service's account fields (username, bio, image) to render a profile.
const identityService = require('../identityService');
const auditLogService = require('../auditLogService');
const { NotFoundError } = require('../gateway/errors');

// followerId -> Set<followeeId>
const followsByFollower = new Map();

function isFollowing(followerId, followeeId) {
  if (!followerId) return false;
  const set = followsByFollower.get(followerId);
  return !!set && set.has(followeeId);
}

function toProfile(user, viewerId) {
  return {
    username: user.username,
    bio: user.bio,
    image: user.image,
    following: isFollowing(viewerId, user.id),
  };
}

function getProfile(username, viewerId) {
  const user = identityService.getByUsername(username);
  if (!user) throw new NotFoundError('profile');
  return toProfile(user, viewerId);
}

function follow(followerId, username) {
  const target = identityService.getByUsername(username);
  if (!target) throw new NotFoundError('profile');
  const set = followsByFollower.get(followerId) || new Set();
  set.add(target.id);
  followsByFollower.set(followerId, set);
  auditLogService.record(followerId, 'follow', 'profile', username);
  return toProfile(target, followerId);
}

function unfollow(followerId, username) {
  const target = identityService.getByUsername(username);
  if (!target) throw new NotFoundError('profile');
  const set = followsByFollower.get(followerId);
  if (set) set.delete(target.id);
  auditLogService.record(followerId, 'unfollow', 'profile', username);
  return toProfile(target, followerId);
}

function followeesOf(followerId) {
  return followsByFollower.get(followerId) || new Set();
}

module.exports = { getProfile, follow, unfollow, isFollowing, followeesOf, toProfile };
