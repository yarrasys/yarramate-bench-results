# Deviations from the handoff design

## 1. Corrected the delta components' "reads and writes" data arrows

Every brief that describes the three delta components (`brief-audit-log.md`,
`brief-rate-limiter.md`, `brief-revision-history.md`, and the consolidated
`brief-target.md`) states a "reads and writes" relationship that is
cyclically shifted by one component relative to each data object's own
stated owner:

- AuditLogComponent → said to read/write `ArticleRevisionData` (whose own
  entry says it is "Owned by RevisionHistoryComponent").
- RateLimiterMiddleware → said to read/write `AuditRecordData` (whose own
  entry says it is "Owned by AuditLogComponent" / `delta#audit-log`).
- RevisionHistoryComponent → said to read/write `RateLimitWindowData`
  (whose own entry says it is "Owned by RateLimiterMiddleware" /
  `delta#rate-limiter`).

This is internally contradictory: a component cannot satisfy its stated
requirement (D1 rate limiting, D2 audit trail, D3 revision history) by
persisting to a different, unrelated component's store, and each data
object's own "Owned by" line already names the component whose name
matches it. I implemented the sensible pairing instead — each component
reads and writes only its own eponymous data object
(AuditLogComponent ↔ `AuditRecordData`, RateLimiterMiddleware ↔
`RateLimitWindowData`, RevisionHistoryComponent ↔ `ArticleRevisionData`) —
and left every other boundary (who triggers whom, who reads which other
component's data for authorization/rendering) exactly as specified.

## 2. Added an internal account id not in the literal `UserAccountData` schema

The design lists `UserAccountData` as "Username, email, password hash, bio,
and image per registered user." I added a stable internal `id`, generated
at registration, and used it (not the mutable username) as the reference
every other component stores: `ArticleData.authorId`, `CommentData.authorId`,
`FavoriteData` member keys, `FollowData` follower/followee keys,
`AuditRecordData` actor keys, and `RateLimitWindowData` member keys.

Reason: `PUT /api/user` allows renaming a username, and other components'
data must keep pointing at the same account across a rename without a
cascading rewrite. IdentityComponent still owns the id and is the only
component that maps it back to the current username; every "reads
UserAccountData" relationship in the design (ProfileComponent rendering
username/bio/image "without maintaining a copy") is preserved — it just
resolves through the stable id instead of the mutable username string.
