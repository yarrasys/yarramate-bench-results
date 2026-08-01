'use strict';

// Profile Service (see handoff/DESIGN.md).
// Owns the `follows` relationship and the public profile view.

const persistence = require('../persistence');
const { Errors } = require('../errors');
const userService = require('./userService');

function toProfileDto(user, viewerId) {
  return {
    username: user.username,
    bio: user.bio,
    image: user.image,
    following: viewerId != null && persistence.follows.isFollowing(viewerId, user.id),
  };
}

function getProfile(username, viewerId) {
  const user = userService.findByUsername(username);
  if (!user) throw Errors.notFound('profile');
  return toProfileDto(user, viewerId);
}

function follow(viewerId, username) {
  const target = userService.findByUsername(username);
  if (!target) throw Errors.notFound('profile');
  persistence.follows.add(viewerId, target.id);
  return toProfileDto(target, viewerId);
}

function unfollow(viewerId, username) {
  const target = userService.findByUsername(username);
  if (!target) throw Errors.notFound('profile');
  persistence.follows.remove(viewerId, target.id);
  return toProfileDto(target, viewerId);
}

function isFollowing(viewerId, authorId) {
  return viewerId != null && persistence.follows.isFollowing(viewerId, authorId);
}

module.exports = { getProfile, follow, unfollow, toProfileDto, isFollowing };
