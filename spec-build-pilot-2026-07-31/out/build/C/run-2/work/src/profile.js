// ProfileComponent — owns FollowData (follower/followee pairs) and renders
// the public Profile view embedded wherever an author is shown. Reads
// UserAccountData (via IdentityComponent) to render username/bio/image
// without keeping its own copy.

const identity = require('./identity');
const { fieldError } = require('./errors');

const followingByFollower = new Map(); // followerId -> Set(followeeId)

function isFollowing(followerId, followeeId) {
  if (followerId == null) return false;
  const set = followingByFollower.get(followerId);
  return !!set && set.has(followeeId);
}

function renderProfile(userId, viewerId) {
  const record = identity.getById(userId);
  return {
    username: record.username,
    bio: record.bio,
    image: record.image,
    following: isFollowing(viewerId, userId),
  };
}

function resolveOrThrow(username) {
  const id = identity.findIdByUsername(username);
  if (id == null) throw fieldError(404, 'profile', 'not found');
  return id;
}

function getProfile(username, viewerId) {
  const id = resolveOrThrow(username);
  return renderProfile(id, viewerId);
}

function follow(followerId, username) {
  const targetId = resolveOrThrow(username);
  let set = followingByFollower.get(followerId);
  if (!set) {
    set = new Set();
    followingByFollower.set(followerId, set);
  }
  set.add(targetId);
  return renderProfile(targetId, followerId);
}

function unfollow(followerId, username) {
  const targetId = resolveOrThrow(username);
  const set = followingByFollower.get(followerId);
  if (set) set.delete(targetId);
  return renderProfile(targetId, followerId);
}

function followingSet(followerId) {
  return followingByFollower.get(followerId) || new Set();
}

exports.getProfile = getProfile;
exports.follow = follow;
exports.unfollow = unfollow;
exports.renderProfile = renderProfile;
exports.isFollowing = isFollowing;
exports.followingSet = followingSet;
