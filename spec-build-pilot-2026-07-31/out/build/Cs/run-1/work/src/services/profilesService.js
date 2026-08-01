// Profiles Service. Public profile lookup and the follow/unfollow
// relationship between users. Owns the Follow edge; depends on Identity
// Service's account fields (username, bio, image) to render a profile.
const { fieldError } = require('../errors');
const identityService = require('./identityService');
const auditLogService = require('./auditLogService');

// follower username -> Set<followee username>
const followsByFollower = new Map();

function isFollowing(followerUsername, followeeUsername) {
  if (!followerUsername) return false;
  const set = followsByFollower.get(followerUsername);
  return !!set && set.has(followeeUsername);
}

function toProfileDTO(account, viewerUsername) {
  return {
    username: account.username,
    bio: account.bio,
    image: account.image,
    following: isFollowing(viewerUsername, account.username),
  };
}

function assertAccount(username) {
  const account = identityService.getByUsername(username);
  if (!account) throw fieldError(404, 'profile', 'not found');
  return account;
}

function getProfile(username, viewerUsername) {
  const account = assertAccount(username);
  return toProfileDTO(account, viewerUsername);
}

function follow(viewerUser, targetUsername) {
  const account = assertAccount(targetUsername);
  let set = followsByFollower.get(viewerUser.username);
  if (!set) {
    set = new Set();
    followsByFollower.set(viewerUser.username, set);
  }
  set.add(account.username);
  auditLogService.record(viewerUser.username, 'follow', 'profile', account.username);
  return toProfileDTO(account, viewerUser.username);
}

function unfollow(viewerUser, targetUsername) {
  const account = assertAccount(targetUsername);
  const set = followsByFollower.get(viewerUser.username);
  if (set) set.delete(account.username);
  auditLogService.record(viewerUser.username, 'unfollow', 'profile', account.username);
  return toProfileDTO(account, viewerUser.username);
}

module.exports = { getProfile, follow, unfollow, isFollowing, toProfileDTO };
