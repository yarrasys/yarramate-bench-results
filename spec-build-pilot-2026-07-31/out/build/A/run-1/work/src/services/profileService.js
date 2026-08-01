'use strict';

// Profile Service: public profile lookups by username and the follow/
// unfollow relationship between users. Owns the follows join table and is
// the only component that resolves "does A follow B" or lists followees.

const userRepository = require('../repositories/userRepository');
const followRepository = require('../repositories/followRepository');
const { notFoundError } = require('../gateway/errors');

function buildProfileForUser(userRow, viewerId) {
  return {
    username: userRow.username,
    bio: userRow.bio,
    image: userRow.image,
    following: viewerId ? followRepository.isFollowing(viewerId, userRow.id) : false,
  };
}

function getProfile(username, viewerId) {
  const row = userRepository.findByUsername(username);
  if (!row) throw notFoundError({ profile: ['not found'] });
  return buildProfileForUser(row, viewerId);
}

function follow(viewerId, username) {
  const target = userRepository.findByUsername(username);
  if (!target) throw notFoundError({ profile: ['not found'] });
  followRepository.follow(viewerId, target.id);
  return buildProfileForUser(target, viewerId);
}

function unfollow(viewerId, username) {
  const target = userRepository.findByUsername(username);
  if (!target) throw notFoundError({ profile: ['not found'] });
  followRepository.unfollow(viewerId, target.id);
  return buildProfileForUser(target, viewerId);
}

function isFollowing(viewerId, targetUserId) {
  return viewerId ? followRepository.isFollowing(viewerId, targetUserId) : false;
}

function listFolloweeIds(viewerId) {
  return followRepository.followeeIdsOf(viewerId);
}

module.exports = {
  buildProfileForUser,
  getProfile,
  follow,
  unfollow,
  isFollowing,
  listFolloweeIds,
};
