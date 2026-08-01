// ProfileComponent — owns follow relationships (FollowData) and renders the
// public Profile view, embedded wherever an author is shown.
const identityComponent = require('../identity/identity-component');
const { notFound } = require('../shared/errors');

// FollowData: follower-to-followee pairs.
const followsByFollower = new Map(); // followerId -> Set(followeeId)

function isFollowing(followerId, followeeId) {
  if (followerId == null) return false;
  const set = followsByFollower.get(followerId);
  return !!set && set.has(followeeId);
}

function toProfileJSON(user, viewerId) {
  return {
    username: user.username,
    bio: user.bio,
    image: user.image,
    following: isFollowing(viewerId, user.id),
  };
}

function getProfile(username, viewerId) {
  const user = identityComponent.findByUsername(username);
  if (!user) throw notFound('profile');
  return toProfileJSON(user, viewerId);
}

function followUser(followerId, username) {
  const user = identityComponent.findByUsername(username);
  if (!user) throw notFound('profile');
  if (!followsByFollower.has(followerId)) followsByFollower.set(followerId, new Set());
  followsByFollower.get(followerId).add(user.id);
  return toProfileJSON(user, followerId);
}

function unfollowUser(followerId, username) {
  const user = identityComponent.findByUsername(username);
  if (!user) throw notFound('profile');
  const set = followsByFollower.get(followerId);
  if (set) set.delete(user.id);
  return toProfileJSON(user, followerId);
}

function followedIds(followerId) {
  return followsByFollower.get(followerId) || new Set();
}

module.exports = { getProfile, followUser, unfollowUser, toProfileJSON, isFollowing, followedIds };
