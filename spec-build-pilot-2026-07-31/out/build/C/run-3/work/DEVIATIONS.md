# Deviations from the handoff

The handoff briefs in `handoff/` are individually consistent but, taken
together, contain a few internal contradictions about data ownership
(likely artifacts of how the ad-hoc briefs were extracted from a larger
design graph). Where a brief conflicted with itself across files, I picked
the interpretation that matched the component actually implementing the
behavior, and recorded the call here.

1. **"Follow relationship" owned by Profile Service, not Auth Service.**
   `brief-auth-service.md` and `brief-follow-relationship.md` state the Auth
   Service "reads and writes Follow relationship," while
   `brief-profile-service.md` states the Profile Service "owns ... the
   follow/unfollow relationship between users." These can't both be true.
   No Auth Service endpoint (register, login, get/update current user) ever
   needs follow data, whereas the Profiles API's follow/unfollow endpoints
   are entirely owned by the Profile Service. I put the "Follow relationship"
   store in `src/profile-service`; the Auth Service exposes only read-only
   user-account accessors that the Profile Service calls.

2. **"Comment" owned solely by Comment Service.** `brief-article-service.md`
   and `brief-comment.md` list the Article Service as reading/writing
   "Comment," but `brief-comment-service.md` and `brief-comments-api.md`
   assign all comment list/create/delete behavior and the Comments API to
   the Comment Service. I treated the Article Service mention as
   graph-adjacency noise (Comment "belongs to" Article) rather than a real
   storage responsibility, and gave the Comment Service exclusive ownership
   of the comment store. The Comment Service reads "Article" only through
   the Article Service's read-only existence check, to validate the parent
   article on every operation.

3. **Comment Service does not write "User account."** Several briefs say the
   Comment Service "reads and writes User account," but no comment operation
   legitimately mutates a user account — comments only need the author's
   public profile for display. The Comment Service uses only the Auth
   Service's read-only accessors.

4. **Profile Service has no dependency on "Article."** `brief-profile-service.md`
   says the Profile Service "reads and writes Article," but none of the
   Profiles API operations (get profile, follow, unfollow) touch article
   data. The "following" flag on an article's embedded author profile flows
   the other way: the Article/Comment Service calls into the Profile
   Service, not vice versa. Treated as graph noise; no Article dependency
   was added to the Profile Service.

5. **Revision author-only check composed at the API Gateway, not inside the
   Revision Service.** The Revision Service brief says it "reads Article" to
   answer `GET /api/articles/:slug/revisions` author-only. Importing the
   Article Service from the Revision Service would create a circular module
   dependency, since the Article Service already depends on the Revision
   Service (to delegate revision capture on every `PUT`). Instead, the route
   handler in `src/api-gateway/routes.js` looks up the article's author via
   the Article Service's read-only accessor and the revision list via the
   Revision Service, then performs the 403 check itself. Both components
   still only expose read-only accessors across the boundary; the
   composition point moved from the Revision Service to the Gateway.

Nothing else here contradicts the handoff; component names, the Gateway's
exclusive ownership of the rate-limit/audit-log cross-cutting concerns, and
the Article Service's exclusive delegation of revision capture to the
Revision Service are implemented as specified.
