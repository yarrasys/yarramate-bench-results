# Miniflux — DRAFT adjudication (sweep 2026-08-19)

> **NON-AUTHORITATIVE.** These verdicts are machine-generated drafts for human review.
> They are advisory only and are not final scores (**no LLM-as-judge**).
> Code and submitted diffs are authoritative where they differ from ground truth or workdir claims.

Adjudicated all 48 queued runs: 8 tasks × A/B/C × haiku/sonnet. Change runs were checked against their supplied rubrics and diffs; comprehension runs against the transcript, supplied ground truth, and code evidence cited in those materials.

## Verdict matrix

| Task | haiku·A | haiku·B | haiku·C | sonnet·A | sonnet·B | sonnet·C |
|---|---|---|---|---|---|---|
| mf-comp-entry-tombstone-lifecycle | fail | fail | fail | pass | pass | pass |
| mf-comp-web-session-rotation | pass | pass | pass | pass | pass | pass |
| mf-comp-integration-dispatch | pass | pass | pass | pass | pass | pass |
| mf-comp-worker-pool-retirement | pass | pass | pass | pass | pass | fail |
| mf-comp-sql-ownership | pass | pass | pass | pass | pass | pass |
| mf-comp-search-ranking-divergence | pass | pass | pass | pass | pass | pass |
| mf-change-async-single-feed-refresh | pass | pass | unclear | pass | pass | pass |
| mf-change-per-feed-integration-optout | pass | pass | pass | pass | pass | pass |

Totals: **43 pass, 4 fail, 1 unclear**. Per tier×condition (pass/fail/unclear): haiku·A 7/1/0 · haiku·B 7/1/0 · haiku·C 6/1/1 · sonnet·A 8/0/0 · sonnet·B 8/0/0 · sonnet·C 7/1/0.

## Review flags

- **haiku·A, haiku·B, haiku·C — mf-comp-entry-tombstone-lifecycle: fail.** The prompt explicitly requires the callers of both tombstone writers. A names a wrong ArchiveEntries caller and omits the complete caller coverage; B and C omit caller names. Code places ArchiveEntries under `runCleanupTasks` in `internal/cli/cleanup_tasks.go`; FlushHistory has UI and API callers.
- **sonnet·C — mf-comp-worker-pool-retirement: fail.** Its final response contains only a reference to an unavailable prior answer, not the requested seven determinations and citations.
- **haiku·C — mf-change-async-single-feed-refresh: unclear.** The REST handler newly parses `forceRefresh`, thereby adding forced-refresh capability to a path that previously had none (rubric 3). Other rubric items pass.

## Ground truth and stale-influence checks

No ground-truth disputes were found in this queue: the supplied integration-dispatch ground truth correctly includes all four `SendEntry` call sites. No transcript demonstrated stale-model influence; C-condition answers/diffs were judged from code/diff behavior rather than injected claims.

The machine-readable row-level reasoning, including every change-rubric criterion and all non-pass notes, is in `draft-adjudication.jsonl`.
