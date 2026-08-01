# Deviations from handoff/DESIGN.md

## User repository shared between Auth Service and User Service

**Component:** Auth Service, User Service, Persistence Layer (`src/persistence/userRepo.js`)

**What was done instead:** The design's ownership table splits the `User`
entity into two logically-owned slices on the same physical row —
credentials (Auth Service) and profile fields: email, username, bio,
image, password (User Service) — and says User Service should reach
uniqueness data only through Auth Service's `findByEmail`/`findByUsername`,
never by querying the users table directly. In this implementation, both
`src/services/authService.js` and `src/services/userService.js` import
`src/persistence/userRepo.js` directly. `userService.js` does route
uniqueness checks through `authService.findByUsername`/`findByEmail` (not
its own repo query) as specified, but it calls `userRepo.updateFields`
itself for the non-password fields it owns, rather than going through a
method exposed by Auth Service.

**Why:** `User` is one physical table with two documented column-owners,
not two entities. Treating the Persistence Layer's `userRepo` as shared
low-level infrastructure (the same way both `articleRepo` and `db.js`
itself are shared infrastructure) rather than "another component's public
interface" keeps the write path for profile fields inside User Service
(honoring the ownership rule in spirit — User Service is still the only
*caller* that mutates those columns) without adding a pass-through
`authService.updateProfileFields()` method that would exist purely to
satisfy the letter of the boundary rule. The uniqueness-check boundary
(the part of the rule the design's rationale actually cares about —
"never by querying the users table directly" for the *lookup* case) is
respected as written.

No other component boundaries, data-ownership rules, or build-order
decisions in the handoff were deviated from.
