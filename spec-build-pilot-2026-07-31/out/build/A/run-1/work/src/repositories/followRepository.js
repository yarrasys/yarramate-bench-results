'use strict';

// Persistence Layer for the follows join table. Owned exclusively by Profile
// Service - no other component may write to it.

const db = require('../db');

function key(followerId, followeeId) {
  return `${followerId}:${followeeId}`;
}

function follow(followerId, followeeId) {
  db.follows.add(key(followerId, followeeId));
}

function unfollow(followerId, followeeId) {
  db.follows.delete(key(followerId, followeeId));
}

function isFollowing(followerId, followeeId) {
  return db.follows.has(key(followerId, followeeId));
}

function followeeIdsOf(followerId) {
  const prefix = `${followerId}:`;
  const result = [];
  for (const entry of db.follows) {
    if (entry.startsWith(prefix)) {
      result.push(Number(entry.slice(prefix.length)));
    }
  }
  return result;
}

module.exports = { follow, unfollow, isFollowing, followeeIdsOf };
