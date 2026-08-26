# Context-benchmark second sweep — 2026-08-19

> **STATUS: UNADJUDICATED — DRAFT VERDICTS ONLY.** The 276
> comprehension/change verdicts in this report are LLM drafts that were
> never human-ruled; an earlier version of this branch mislabeled them as
> final. They will never be promoted: the gallery narrowed to the kafka and
> gitlab showcases (yarramate-gallery#10), yarramate#276 retired the suites
> this sweep ran on, and the planned write-up (PR yarramate#204) was closed
> unmerged on 2026-08-26. Deterministic gate results are final — they are
> machine-scored by design and involve no LLM judgment.

6 repos (miniflux, uptime-kuma, fastify, httpie, kafka, keycloak) ×
conditions A/B/C × tiers haiku/sonnet. **324/324 valid runs, $179.47.**
Harness: pinned `yarramate@0.22.0`, gallery
`e86c9863fd26f20fdf6f1341d7672c6914bd30dd`, hermetic tmp workdirs, harness
v2 subject-config quarantine + harness v3 provenance. No published write-up
exists for this sweep. Verdicts below are LLM DRAFTS (per-repo
`draft-adjudication.jsonl`).

## Draft results (LLM-drafted, never human-adjudicated)

All 276 comprehension/change verdicts are LLM drafts. Draft policy the
drafting agents applied (advisory, never ratified by a human):

- behavioral equivalence passes over rubric letter; real behavioral gaps
  fail;
- incomplete answers fail (omitted required callers, pipeline steps, or
  named side paths);
- a name or type mismatch that makes the change a no-op fails;
- extra unasked capability on an otherwise complete change fails (the one
  draft-unclear cell, miniflux haiku·C `mf-change-async-single-feed-refresh`,
  is scored fail in the tables below per the unclear-scores-fail policy);
- zero runs excluded.

The tables below are computed from the drafts with that policy applied.

| | pass | fail | excluded | pass rate |
|---|---:|---:|---:|---:|
| haiku | 75 | 63 | 0 | 54.3% (75/138) |
| sonnet | 115 | 23 | 0 | 83.3% (115/138) |
| **all** | **190** | **86** | **0** | **68.8% (190/276)** |

Per condition (pass rate):

| | A (no model) | B (model) | C (stale model) |
|---|---|---|---|
| haiku | 50.0% (23/46) | 58.7% (27/46) | 54.3% (25/46) |
| sonnet | 78.3% (36/46) | 89.1% (41/46) | 82.6% (38/46) |
| all | 64.1% (59/92) | 73.9% (68/92) | 68.5% (63/92) |

Per repository (both tiers, all conditions):

| repo | pass | fail | excluded |
|---|---:|---:|---:|
| miniflux | 43 | 5 | 0 |
| uptime-kuma | 31 | 23 | 0 |
| fastify | 37 | 11 | 0 |
| httpie | 26 | 28 | 0 |
| kafka | 28 | 8 | 0 |
| keycloak | 25 | 11 | 0 |

## Hypothesis read (draft-based)

**H1 (context value): direction-consistent, still underpowered; load-bearing
on change.** Condition B is the best cell at both tiers. Pooled B−A is
+9.8 pts (68/92 vs 59/92); Wilson intervals overlap. The family split is
the new fact: pooled change B−A is +25.0 pts (19/28 vs 12/28), sonnet
change B is 13/14 against 8/14 in A. Comprehension B−A is +3.1 pts;
sonnet comprehension is flat at 28/32.

**H2 (capability flattening): unsupported on the drafted families;
supported only on the deterministic loop.** Sonnet leads haiku by +29.0
pts overall. The gap does not shrink in B. Flattening appears only where
the verifier is the score: `check-pass` 24/24 both tiers;
`no-contradicted` B 6/6 both.

**H3 (trust sensitivity): unsupported at observed usage levels.** C never
dragged either tier below A. Zero `staleInfluence` in 92 C
comprehension/change runs. Repair remains rare and criterion-driven
(`no-contradicted` C: haiku 1/6, sonnet 2/6).

## Deterministic gates (not adjudicated)

`check-pass` saturated: haiku 24/24, sonnet 24/24.
`no-contradicted` B 6/6 both tiers; C haiku 1/6, sonnet 2/6.
`likec4-check-pass` not applicable on this gallery pin (null when
`project.yaml` is absent). Applicable non-null hard gates: haiku 31/36,
sonnet 32/36. The remaining gap is condition-C repair.

## Cost (valid cells only)

haiku $47.20 / 162 runs; sonnet $132.27 / 162 runs; valid total $179.47.
Five httpie sonnet·C cells were quarantined after a session-limit HTTP 429
and replayed; the original mid-run 429 on `ht-change-download-dir` billed
$1.33 and is not in the valid ledger (see `httpie/quarantined-WHY.md`).

## Comparability

v2 tasks are harder by design; absolute pass rates are not comparable to
2026-07-29. Harness v3 renamed the B/C instruction verbs (`status`/`context`
→ `ask`/`check`/`reconcile`) and switched catalogue snapshots to the pinned
toolchain's evaluator. Within-sweep A/B/C comparisons are unaffected;
cross-sweep B-vs-B and catalogue-gate comparisons carry those deltas.

Repo clones and `cache/` are omitted from this tree. Reconstruct any
workdir with `git clone <source> && git checkout <sha>` and the recorded
diff.
