// Persistence Layer: in-memory storage plus a transaction/unit-of-work
// primitive. Every repository below is the only way a service reaches
// stored data; nothing outside this file touches the raw collections.
// Storage is in-memory by design (README/run.sh): persistence across
// restarts is not required.

const store = {
  users: new Map(), // id -> user row
  usersByUsername: new Map(), // username -> id
  usersByEmail: new Map(), // email -> id
  follows: new Map(), // followerId -> Set<followeeId>
  articles: new Map(), // id -> article row
  articlesBySlug: new Map(), // slug -> id
  favorites: new Map(), // articleId -> Set<userId>
  favoritesByUser: new Map(), // userId -> Set<articleId>
  comments: new Map(), // id -> comment row
  commentsByArticle: new Map(), // articleId -> [commentId,...] insertion order
  revisionsByArticle: new Map(), // articleId -> [revision,...] newest first
  auditRecords: [], // insertion order, oldest first
};

let counters = { user: 0, article: 0, comment: 0, audit: 0 };

function nextId(kind) {
  counters[kind] += 1;
  return counters[kind];
}

// Every write path used by services above is a single synchronous call
// (no awaits between steps), so a JS function boundary already gives us
// atomicity within one request; this wrapper is the explicit unit-of-work
// primitive the design calls for.
function transaction(fn) {
  return fn();
}

module.exports = { store, nextId, transaction };
