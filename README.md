# yarramate-bench-results

Raw artifacts for the [YarraMate context benchmark](https://github.com/yarrasys/yarramate/tree/main/docs/research/context-benchmark):
every prompt, transcript, diff, deterministic score, and the complete
adjudication trail behind the published results. The published write-up
lives in the main repo as
[RESULTS-2026-07-29.md](https://github.com/yarrasys/yarramate/blob/main/docs/research/context-benchmark/RESULTS-2026-07-29.md);
this repo exists so every number there can be spot-checked against its
source run.

The second sweep (2026-08-19) was **never human-adjudicated and its
write-up was never published**: PR yarramate#204 was closed unmerged on
2026-08-26 after the gallery narrowed to the kafka and gitlab showcases
(yarramate-gallery#10) and yarramate#276 retired the suites the sweep ran
on. Its raw artifacts and LLM draft verdicts are preserved below as a
record; none of its comprehension/change numbers are authoritative.

```text
sweep-2026-08-19/            # second sweep: 6 repos × A/B/C × 2 tiers, 324 valid runs — UNADJUDICATED
  SWEEP-REPORT.md            # synthesis over LLM DRAFT verdicts (non-authoritative)
  <repo>/DRAFT-ADJUDICATION.md      # LLM-drafted advisory verdicts (non-authoritative)
  <repo>/draft-adjudication.jsonl   # the draft verdicts themselves (never human-ruled)
  <repo>/<tier>/runs.jsonl          # per-run records: condition, task, exit, tokens, cost
  <repo>/<tier>/scores.jsonl        # deterministic gate results
  <repo>/<tier>/.../<condition>/<task>/   # prompt.txt, transcript.json, diff.patch, inject.json (C)
  httpie/quarantined-WHY.md         # session-limit 429 tails, replayed, not in the valid ledger
sweep-2026-07-29/            # first sweep: 4 repos × A/B/C × 2 tiers, 164 runs
  SWEEP-REPORT.md            # synthesis incl. FINAL human-adjudicated section
  <repo>/...                 # same per-repo layout as above
pilot-2026-07-29/            # the sizing pilot (miniflux, A/B) + its report and adjudication
  invalid-attempt-1/         # first pilot attempt, kept for honesty: contaminated by
                             # user-level agent config leaking into runs (see WHY-INVALID.md)
```

Ground rules these artifacts were produced under: the task suite was frozen
before any run; condition instructions are verbatim-identical between fresh
and falsified-model runs; no LLM verdict feeds published headline numbers —
where a sweep was adjudicated (the pilot and sweep-2026-07-29), the
`adjudication-final.jsonl` files carry the human rulings and the policy they
were made under is recorded in the report. The 2026-08-19 sweep has no human
rulings: its comprehension/change cells stopped at LLM drafts, and only its
deterministic gate results are final. Subject repositories are analyzed
at pinned commits recorded in each suite file; repo clones themselves are
omitted here (reconstruct any workdir with `git clone <source> && git
checkout <sha>` and the recorded diff).

Negative and null results are part of the record, as is the quarantined
invalid attempt — benchmarks that only publish their clean runs aren't
telling you much.
