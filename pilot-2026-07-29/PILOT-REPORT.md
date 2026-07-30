# Context-benchmark pilot report — 2026-07-29

Scope: miniflux suite (7 tasks), conditions A/B, tiers haiku/sonnet — 24 valid
runs, hermetic workdirs (contaminated first attempt quarantined in
`invalid-attempt-1/`). Spend ≈ $17 including the invalid attempt and
session-limit retries (haiku $3.04, sonnet $11.09, waste ≈ $3).

Verdicts below are DRAFT (LLM-assisted, non-authoritative) pending human
adjudication — see `DRAFT-ADJUDICATION.md` / `draft-adjudication.jsonl`.

## Results

| Task | haiku·A | haiku·B | sonnet·A | sonnet·B |
|---|---|---|---|---|
| comp-integration-dispatch | pass † | unclear † | pass † | pass † |
| comp-worker-pool-retirement | pass | pass | pass | pass |
| comp-sql-ownership | pass | pass | pass | pass |
| change-async-single-feed-refresh | pass ⚠ | pass | pass | pass |
| change-per-feed-integration-optout | unclear | pass | pass | pass |
| mm-add-metrics-component | — | all gates pass | — | all gates pass |
| mm-remove-media-proxy | — | all gates pass | — | all gates pass |

18 pass / 0 fail / 2 unclear (both haiku precision errors). All 8 change
diffs compile (`go build ./...`).

## Findings

1. **H2 signal (deterministic)**: both tiers passed every model-maintenance
   gate (check-pass, no-contradicted, likec4-check-pass) — haiku inside the
   loop matched sonnet exactly on the mechanized dimensions. n=2 tasks; real
   but tiny.
2. **Haiku never opened the workspace in any B run** (0/5; sonnet 5/5, 1–6
   CLI calls per run). Haiku's B cells therefore measure *discoverability
   failure*, not workspace value. This is the adoption thesis showing up
   inside the benchmark: "the CLI is installed" is not enough affordance for
   a weak tier.
3. **Ceiling effect at sonnet**: sonnet·A already sweeps this suite, so B's
   value appears behaviourally (workspace→code triangulation) rather than in
   outcomes. Harder tasks/repos are needed to separate conditions at the
   strong tier.
4. **Frozen ground-truth erratum**: comp-integration-dispatch GT lists two
   `SendEntry` call sites; code has four (googlereader/handler.go:314,
   fever/handler.go:459 additionally). Sonnet beat the GT in both conditions.
   Needs an errata mechanism (suite version bump), never a silent edit.
5. **Wrong-file metric miscalibrated for optout task**: `touches` omits
   `internal/storage/feed_query_builder.go`, which every correct
   implementation must touch (row scanning lives there). Same errata route.
6. **Scorer gap**: `catalogue-not-worse` returns null — the runner never
   snapshots a catalogue baseline at materialization time.
7. **Harness-hygiene validity threat (incident)**: user-level agent config
   (memory/plugin hooks) leaked into agents non-uniformly by tier under
   `~/work/...` paths — sonnet obeyed the injected policy and stalled, haiku
   ignored it. Fixed by hermetic tmp workdirs; should be added to DESIGN.md's
   threats list.

## Decisions before the full sweep

- **Condition B realism**: keep the neutral instruction and accept weak-tier
  non-use as data, or place the product's own `AGENTS.md` pointer (what
  `init` writes, ADR 0040) in B workdirs — product-faithful discoverability,
  uniform across tiers, still preference-neutral. Recommended: add the
  pointer; it is what a real adopted repo looks like.
- **Errata process**: suite version bump carrying GT fix + touches fix,
  with the pilot reported against the original frozen suite.
- Runner patches: catalogue baseline snapshot; add AGENTS.md placement if
  decided.
