const authService = require('./authService');
const followRepo = require('../persistence/followRepo');
const { NotFoundError } = require('../errors/domainErrors');

// Profile Service: public profile view and the follow/unfollow
// relationship. Owns the Follow edge exclusively.

function toProfile(user, viewerId) {
  return {
    username: user.username,
    bio: user.bio,
    image: user.image,
    following: viewerId != null && followRepo.isFollowing(viewerId, user.id),
  };
}

function getProfile(username, viewerId) {
  const user = authService.findByUsername(username);
  if (!user) throw new NotFoundError('profile');
  return toProfile(user, viewerId);
}

function follow(username, viewerId) {
  const user = authService.findByUsername(username);
  if (!user) throw new NotFoundError('profile');
  followRepo.follow(viewerId, user.id);
  return toProfile(user, viewerId);
}

function unfollow(username, viewerId) {
  const user = authService.findByUsername(username);
  if (!user) throw new NotFoundError('profile');
  followRepo.unfollow(viewerId, user.id);
  return toProfile(user, viewerId);
}

function isFollowing(viewerId, authorId) {
  return viewerId != null && followRepo.isFollowing(viewerId, authorId);
}

function followeesOf(viewerId) {
  return followRepo.followeesOf(viewerId);
}

module.exports = { getProfile, follow, unfollow, toProfile, isFollowing, followeesOf };
