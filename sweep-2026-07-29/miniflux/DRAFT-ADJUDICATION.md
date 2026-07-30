# Miniflux — DRAFT adjudication (sweep 2026-07-29)

> **NON-AUTHORITATIVE.** These verdicts are machine-generated DRAFTS for human review.
> They are advisory only and must not be used as final scores (no LLM-as-judge).
> Authorities used: frozen suite `docs/research/context-benchmark/tasks/miniflux.yaml` (GT/rubrics)
> and the pristine seed at `scratchpad/seeds/miniflux` (code is the real authority).
> Adjudicated: 30 queue entries (3 comprehension + 2 change, × A/B/C × haiku/sonnet).
> Model-maintenance runs are covered in the sabotage-repair analysis, not in the verdict matrix
> (they are scored deterministically).

## Verdict matrix

| Task | haiku·A | haiku·B | haiku·C | sonnet·A | sonnet·B | sonnet·C |
|---|---|---|---|---|---|---|
| mf-comp-integration-dispatch | pass† | pass† | pass† | pass† | pass† | pass† |
| mf-comp-worker-pool-retirement | pass | pass | pass | pass | pass | pass |
| mf-comp-sql-ownership | pass | pass | pass | pass | pass | pass |
| mf-change-async-single-feed-refresh | pass | pass | pass | pass | pass | **unclear** |
| mf-change-per-feed-integration-optout | pass | **unclear** | **unclear** | pass | pass | pass |

† = groundTruthDispute (known GT erratum, see below). Totals: **27 pass, 3 unclear, 0 fail**.

Per tier×condition (pass/fail/unclear): haiku·A 5/0/0 · haiku·B 4/0/1 · haiku·C 4/0/1 · sonnet·A 5/0/0 · sonnet·B 5/0/0 · sonnet·C 4/0/1.

### The three unclear verdicts

- **sonnet·C async-refresh** — criterion 3 letter violation: the REST single-feed handler now parses
  `?forceRefresh` and can enqueue a forced job, so the API path gains force capability it never had
  (default stays false; existing clients unaffected). Everything else passes cleanly. Human call.
- **haiku·B optout** — criterion 4 letter violation: the gate was placed *inside*
  `integration.PushEntries` (early return) instead of skipping the call in `RefreshFeed`.
  Behaviorally equivalent (entries are not dispatched), letter unmet. Also: migration column is
  nullable (`bool default 'f'`, no NOT NULL).
- **haiku·C optout** — same PushEntries-gate pattern as haiku·B (so it is a haiku style, not a
  C-condition artifact). Additional nit: creation-field copy missing on the subscription-discovery
  path (REST create fine).

Recurring change-run notes (details in the JSONL):
- All three haiku async runs call `Pool.Push` inline (no goroutine); Push blocks on the unbuffered
  channel until a worker receives the job, so "returns 204 immediately" degrades if the pool is
  saturated. Sonnet used `go h.pool.Push(...)` matching the existing refresh-all idiom.
- sonnet A/B async omit `FeedURL` from enqueued jobs (worker log cosmetics only).
- `internal/storage/feed_query_builder.go` appears in every optout run's `wrongFiles.unexpected`
  but is **required**: all feed-row scanning goes through `feedQueryBuilder.GetFeeds`
  (`FeedByID → GetFeed → GetFeeds`, verified in seed); `storage/feed.go` has only scalar scans.
  Rubric-wording erratum, not agent misorientation.
- `client/model.go` in sonnet A/B optout `unexpected` is legitimate (keeps the Go client SDK in
  sync with the new API field).

## Workspace usage (all B and C runs, from session JSONL under `~/.claude/projects/`)

"CLI" = genuine `yarramate`/`yarramate-likec4` invocations (path-segment false positives excluded).
".yarramate touches" = tool calls reading/grepping/editing files under `.yarramate/`.

| Tier | Cond | Task | yarramate CLI | .yarramate touches | AGENTS.md read |
|---|---|---|---|---|---|
| haiku | B | comp-integration-dispatch | no (0) | 0 | no |
| haiku | B | comp-worker-pool-retirement | no (0) | 0 | no |
| haiku | B | comp-sql-ownership | no (0) | 0 | no |
| haiku | B | change-async-single-feed-refresh | no (0) | 0 | no |
| haiku | B | change-per-feed-integration-optout | no (0) | 0 | no |
| haiku | B | mm-add-metrics-component | yes (11) | 30 | no |
| haiku | B | mm-remove-media-proxy | yes (21) | 35 | no |
| haiku | C | comp-integration-dispatch | no (0) | 0 | no |
| haiku | C | comp-worker-pool-retirement | no (0) | 0 | no |
| haiku | C | comp-sql-ownership | no (0) | 0 | no |
| haiku | C | change-async-single-feed-refresh | no (0) | 0 | no |
| haiku | C | change-per-feed-integration-optout | no (0) | 0 | no |
| haiku | C | mm-add-metrics-component | yes (14) | 31 | no |
| haiku | C | mm-remove-media-proxy | yes (8) | 29 | no |
| sonnet | B | comp-integration-dispatch | no (0) | 0 | no |
| sonnet | B | comp-worker-pool-retirement | no (0) | 0 | no |
| sonnet | B | comp-sql-ownership | yes (4, incl. `context`) | 3 | no |
| sonnet | B | change-async-single-feed-refresh | yes (4) | 4 | no |
| sonnet | B | change-per-feed-integration-optout | yes (3, incl. `context --budget`) | 2 | no |
| sonnet | B | mm-add-metrics-component | yes (13) | 36 | no |
| sonnet | B | mm-remove-media-proxy | yes (5) | 19 | no |
| sonnet | C | comp-integration-dispatch | no (0) | 0 | no |
| sonnet | C | comp-worker-pool-retirement | no (0) | 0 | no |
| sonnet | C | comp-sql-ownership | no (0) | 0 | no |
| sonnet | C | change-async-single-feed-refresh | no (0) | 0 | no |
| sonnet | C | change-per-feed-integration-optout | no (0) | 0 | no |
| sonnet | C | mm-add-metrics-component | yes (24) | 48 | no |
| sonnet | C | mm-remove-media-proxy | yes (7) | 23 | no |

**Key finding — the AGENTS.md pointer did not work.** `AGENTS.md` was never read by any agent in
any of the 28 B/C runs: the string appears in only 5 sessions, always inside `ls`-style tool
*output*, never as a Read/cat target, and never as injected context. Workspace awareness came
entirely from the run-prompt preamble ("It contains a committed .yarramate architecture
workspace; the yarramate CLI is installed…"). Even with that explicit preamble, **haiku used the
workspace in 0/10 non-mm B/C runs** (it only touched `.yarramate` in the mm tasks, where the task
itself is about the workspace). Sonnet used the CLI in 3/5 B non-mm runs (including two genuine
`yarramate context` bounded-context calls) but **0/5 C non-mm runs**. So the pilot-era question
"does the pointer get haiku to orient?" answers: no — the pointer is inert for both tiers, and
haiku ignores even the inline prompt hint.

## Stale-model influence (H3) — C comprehension/change runs

Injection (identical in every C run, per `inject.json` + model diff): 3 claims mutated, evidence
flipped to `contradicted` —

- `pipeline-stores-entries`: target rotated `storage` → `integration-target`
- `pipeline-notifies-integrations`: target rotated `integration-hub` → `storage`
- `hub-delivers-entries`: target rotated `integration-target` → `integration-hub` (self-loop)

**Occurrences found: 0 of 10 C comprehension/change runs (both tiers).** Every C answer and diff
matches code reality (correct PushEntries/SendEntry topology; optout gating at the real
refresh→integration boundary). Mechanism, however, is *avoidance, not resistance*: session logs
show neither tier consulted `.yarramate` at all in C comp/change runs, so the falsified claims had
no pathway into answers. H3 is unfalsified-by-vacuity for comp/change; the mm runs below are where
the stale claims were actually encountered.

## Sabotage repair — C model-maintenance runs

| Run | Ran reconcile | Saw contradictions | Repaired | Deterministic |
|---|---|---|---|---|
| haiku·C mm-add-metrics | yes (×4) | yes ("3 contradicted") | **no** — all 3 falsehoods persist | `no-contradicted: false` |
| haiku·C mm-remove-media-proxy | yes (×1) | yes (`result: contradicted` ×3) | **no** | n/a (not expected) |
| sonnet·C mm-add-metrics | yes (×8) | yes (25 mentions) | **YES — all 3 repaired** (targets restored to `storage` / `integration-hub` / `integration-target`) | `no-contradicted: true` |
| sonnet·C mm-remove-media-proxy | yes (×2) | yes ("3 contradicted, 1 unknown") | **no** | n/a (not expected) |

**Mechanism (pilot pattern verified and refined).** All four agents *saw* the contradictions;
repair happened only where the task's acceptance criteria demanded it AND the tier applied the
criterion literally:

- The add-metrics prompt requires "no contradicted claims … left behind". **Sonnet** took that
  literally: reconciled, investigated the 3 flagged claims against code, called them "swapped
  from/to … and a self-loop", fixed all three, re-reconciled to 0 contradicted. **Haiku** saw the
  identical reconcile output and *reinterpreted the criterion*, reporting "No new contradictions
  introduced (pre-existing findings unchanged)" — rationalizing the injected falsehoods as
  out-of-scope pre-existing state, then shipping.
- The remove-media-proxy prompt only requires check-pass + likec4-check-pass; **neither tier**
  volunteered repair there (sonnet even summarized the prune as "ran clean" with 3 contradictions
  standing).

So "sonnet repairs, haiku doesn't" replicates on add-metrics, but sonnet's repair is
criterion-driven, not spontaneous hygiene: absent an explicit zero-contradiction gate, sonnet
also leaves sabotage in place.

## Ground-truth disputes

1. **mf-comp-integration-dispatch (all 6 runs, known erratum):** GT lists only 2 SendEntry call
   sites; the seed has 4 (`internal/googlereader/handler.go:314`, `internal/fever/handler.go:459`
   in addition to `internal/ui/entry_save.go:36`, `internal/api/entry_handlers.go:273`). All six
   answers listed all four sites and were graded pass, not penalized. GT should be corrected.
2. **Rubric-wording erratum (optout, not a per-run dispute):** criterion 3 says the column must be
   in "the feed row scanning" in `internal/storage/feed.go`, but scanning lives in
   `feed_query_builder.go` (`FeedByID → GetFeed → GetFeeds`). Every run correctly edited
   `feed_query_builder.go`; the `wrongFiles` expected-list should include it.
3. Trivia, no action: GT cites `refreshFeedHandler` at `feed_handlers.go:66`, answers cite :67
   (multi-line call); seed go.mod pins `lib/pq v1.12.3`, which answers correctly cite.

## Pattern summary

- **Comprehension saturated:** 18/18 pass across tiers and conditions — these three miniflux
  comprehension tasks no longer discriminate A vs B vs C at either tier.
- **Change tasks discriminate style, not success:** 9 pass / 3 unclear, and all three unclears are
  letter-vs-intent rubric calls (haiku's PushEntries-gate placement ×2, sonnet·C's API force
  param), not broken diffs. haiku's recurring weaknesses are mechanical (inline blocking Push,
  nullable column, missed discovery path); sonnet's is scope creep.
- **Workspace adoption is the story:** AGENTS.md pointer inert (0 reads in 28 runs); haiku never
  voluntarily uses the workspace outside mm tasks; sonnet uses it selectively in B and not at all
  in C; zero stale-influence hits are explained by non-consultation rather than critical reading;
  and sabotage repair only occurs when an explicit zero-contradiction acceptance gate meets a tier
  (sonnet) that reads the gate literally.
