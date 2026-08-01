// Profile Service — owns profile lookup and the follow/unfollow
// relationship between users. Owns "Follow relationship"; reads
// "User account" from the Auth Service.
const authService = require('../auth-service/auth-service');
const { NotFoundError } = require('../lib/errors');

// Set of "followerId:followeeId" pairs.
const follows = new Set();

function key(followerId, followeeId) {
  return `${followerId}:${followeeId}`;
}

function isFollowing(followerId, followeeId) {
  if (!followerId) return false;
  return follows.has(key(followerId, followeeId));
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
  const user = authService.findByUsername(username);
  if (!user) throw new NotFoundError('profile');
  return toProfile(user, viewerId);
}

function follow(username, followerId) {
  const user = authService.findByUsername(username);
  if (!user) throw new NotFoundError('profile');
  follows.add(key(followerId, user.id));
  return toProfile(user, followerId);
}

function unfollow(username, followerId) {
  const user = authService.findByUsername(username);
  if (!user) throw new NotFoundError('profile');
  follows.delete(key(followerId, user.id));
  return toProfile(user, followerId);
}

function followeeIds(followerId) {
  const ids = [];
  for (const pair of follows) {
    const [follower, followee] = pair.split(':');
    if (Number(follower) === followerId) ids.push(Number(followee));
  }
  return ids;
}

module.exports = { getProfile, follow, unfollow, isFollowing, toProfile, followeeIds };
