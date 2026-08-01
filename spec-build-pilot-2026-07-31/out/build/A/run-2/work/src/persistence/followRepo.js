const { store } = require('./db');

// Backing repository for the Follow edge. Owned exclusively by Profile
// Service.

function follow(followerId, followeeId) {
  let set = store.follows.get(followerId);
  if (!set) {
    set = new Set();
    store.follows.set(followerId, set);
  }
  set.add(followeeId);
}

function unfollow(followerId, followeeId) {
  const set = store.follows.get(followerId);
  if (set) set.delete(followeeId);
}

function isFollowing(followerId, followeeId) {
  const set = store.follows.get(followerId);
  return !!set && set.has(followeeId);
}

function followeesOf(followerId) {
  const set = store.follows.get(followerId);
  return set ? Array.from(set) : [];
}

module.exports = { follow, unfollow, isFollowing, followeesOf };
