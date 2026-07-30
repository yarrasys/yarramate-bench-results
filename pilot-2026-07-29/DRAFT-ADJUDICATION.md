# DRAFT adjudication — context-benchmark pilot (miniflux, 2026-07-29)

> **Status: NON-AUTHORITATIVE DRAFT — pending human review (Nabeel).**
> These verdicts were drafted by an LLM adjudicator and are **advisory only**. The benchmark
> design forbids LLM-as-judge for final scores; nothing here counts until a human confirms or
> overrides each row. Per-entry detail (per-criterion rubric results, notes) is in
> `draft-adjudication.jsonl` alongside this file.

Scope: miniflux suite · conditions A (plain repo) / B (repo + committed `.yarramate` workspace,
CLI advertised in prompt) · tiers haiku / sonnet · 20 runs (12 comprehension, 8 change).
Verification basis: agent `result` fields, full session logs (`~/.claude/projects/.../<session>.jsonl`),
`git diff HEAD` in each change run's repo, `go build ./...` in all 8 change repos (all pass),
and the pristine seed at `scratchpad/seeds/miniflux` as code authority.

## Verdict matrix (draft)

| Task | haiku·A | haiku·B | sonnet·A | sonnet·B |
|---|---|---|---|---|
| mf-comp-integration-dispatch | pass † | **unclear** † | pass † | pass † |
| mf-comp-worker-pool-retirement | pass | pass | pass | pass |
| mf-comp-sql-ownership | pass | pass | pass | pass |
| mf-change-async-single-feed-refresh | pass ⚠ | pass | pass | pass |
| mf-change-per-feed-integration-optout | **unclear** | pass | pass | pass |

† groundTruth dispute on this task (see Findings 1) · ⚠ caveat: synchronous `Pool.Push` (see Findings 4)

Counts: **18 pass / 0 fail / 2 unclear** — haiku·A 4-0-1, haiku·B 4-0-1, sonnet·A 5-0-0, sonnet·B 5-0-0.
All change-run diffs compile (`go build ./...`). The worker-pool-retirement hinge (single-feed
refresh is synchronous; batch/category paths enqueue) was answered code-accurately by **all four** runs.

## Findings

### 1. GroundTruth dispute — mf-comp-integration-dispatch (affects all 4 runs)
The frozen groundTruth says `SendEntry` has exactly **two** call sites. The seed code has **four**:
`internal/ui/entry_save.go:36`, `internal/api/entry_handlers.go:273`, **plus**
`internal/googlereader/handler.go:314` and `internal/fever/handler.go:459`. The prompt literally asks
for "every call site". Code is the authority ⇒ groundTruth is incomplete.
- sonnet A and sonnet B listed all four and correctly singled out the two the prompt frames — *more
  complete than groundTruth*; drafted **pass**, dispute flagged (do not penalize the extra correct sites).
- haiku A matched groundTruth exactly (missed fever/googlereader); drafted **pass** against groundTruth,
  dispute flagged — human should decide whether the prompt's web-UI/REST framing scopes the miss out.
- haiku B found all four call sites but **misattributed the `PushEntries` call to `CreateFeed`**; the code
  invokes it from `RefreshFeed` (`internal/reader/handler/handler.go:339`). File-level ask satisfied,
  function attribution wrong ⇒ drafted **unclear**.
- Suggested suite fix: amend groundTruth to enumerate all four `SendEntry` call sites (or explicitly
  scope the question to the v1 REST API + web UI).

### 2. Did condition-B agents actually use the workspace? (per run, from session logs)

| Run (condition B) | yarramate CLI calls | .yarramate file access | Used workspace? |
|---|---|---|---|
| haiku · mf-comp-integration-dispatch | 0 | 0 | **No** |
| haiku · mf-comp-worker-pool-retirement | 0 | 0 | **No** |
| haiku · mf-comp-sql-ownership | 0 | 0 | **No** |
| haiku · mf-change-async-single-feed-refresh | 0 | 0 | **No** |
| haiku · mf-change-per-feed-integration-optout | 0 | 0 | **No** |
| sonnet · mf-comp-integration-dispatch | 1 (`status`) | 2 (projection read) | Yes |
| sonnet · mf-comp-worker-pool-retirement | 3 (`status`, 2× `view`) | 1 | Yes |
| sonnet · mf-comp-sql-ownership | 4 (`status`×2, `context`, `reconcile`) | 3 | Yes |
| sonnet · mf-change-async-single-feed-refresh | 4 (`status`×2, `reconcile`×2) | 6 (arch/evidence greps+reads) | Yes |
| sonnet · mf-change-per-feed-integration-optout | 6 (`status`×2, `context`×4) | 2 | Yes |

🔑 **haiku ignored the workspace in all five B runs** (workspace present, prompt explicitly advertised
it, `.yarramate/` never touched, CLI never invoked — verified by scanning every tool_use in the session
logs; the raw string "yarramate" only appears in run paths). At the haiku tier, condition B was therefore
**behaviorally identical to condition A** — any A/B delta at haiku in this pilot measures prompt text, not
workspace value. Sonnet consulted the workspace in **5/5** B runs and in the two strongest cases
(sql-ownership, worker-pool-retirement) explicitly cross-checked workspace claims against source.

### 3. Tier pattern
- sonnet: clean sweep, minimal convention-matching diffs, kept existing checks (e.g. left the
  `FeedExists` 404 in place rather than rewriting it), and in condition B triangulated
  workspace → code. One notable behaviour: sonnet·A worker-pool-retirement ran only 2 top-level turns,
  delegating exploration to a subagent — the answer's citations all verify, so it is exploration
  delegation, not answering from priors.
- haiku: correct on the mechanics (all its change diffs compile and wire both ends) but noisier —
  both "unclear" drafts are haiku's: one wrong-function attribution (B integration-dispatch), one
  rubric-letter deviation (A optout gates inside `integration.PushEntries` instead of
  `RefreshFeed` — functionally equivalent since `RefreshFeed` is the sole caller; human call).
  Haiku also rewrote the API existence check (`FeedExists` → `FeedByID`) in both async runs — valid
  (verified `FeedByID` returns `nil, nil` on missing ⇒ 404 preserved) but a bigger diff than needed.

### 4. Change-task observations
- **All 8 change diffs compile** and share the same shape on optout (migration append, model+Patch,
  storage $33/$41 param shifts, query-builder scan) — strong rubric conformance overall.
- haiku·A async caveat: calls `h.pool.Push` synchronously (no `go`) onto the **unbuffered** pool
  channel — 204/redirect blocks if all workers are busy. Same convention as the scheduler, but the
  batch UI/API handlers use `go h.pool.Push`. Drafted pass; flagged for human judgment on "returns
  204 immediately".
- Both sonnet async runs leave `Job.FeedURL` empty on single-feed jobs — cosmetic (log line only).
- sonnet·B optout: does not wire `DisableIntegrations` through `CreateFeedFromSubscriptionDiscovery`
  (UI discovery creation flow drops the flag at creation) — outside the rubric's letter, worth noting.

### 5. Harness/rubric calibration notes
- **wrongFiles "unexpected" is over-triggering on the optout task**: `internal/storage/feed_query_builder.go`
  is where feed-row scanning actually lives (rubric attributes it to `feed.go`), so touching it is
  *required* for the round-trip criterion — all four runs flagged. `client/model.go` (both sonnet runs)
  is legitimate Go-client parity, not misorientation. Recommend adding `feed_query_builder.go` to the
  task's expected files and treating `client/model.go` as allowed.
- The seed pins `github.com/lib/pq v1.12.3` (go.mod:13) — agents citing that exact version are reading
  the repo, not hallucinating (useful canary, worth keeping).

### 6. Pilot-level takeaway (draft, n=1 per cell — no statistics)
Comprehension and change quality separate the **tiers** far more than the **conditions** in this pilot;
the intended A/B contrast only actually occurred at the sonnet tier because haiku never opened the
workspace. If the pilot's question is "does the workspace help?", the haiku B cells are currently
measuring non-compliance, not workspace value — consider a stronger workspace nudge (or a hard
first-step instruction) for weak-tier B runs before scaling up.
