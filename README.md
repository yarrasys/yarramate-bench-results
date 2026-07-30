# yarramate-bench-results

Raw artifacts for the [YarraMate context benchmark](https://github.com/yarrasys/yarramate/tree/main/docs/research/context-benchmark):
every prompt, transcript, diff, deterministic score, and the complete
adjudication trail behind the published results. The write-up lives in the
main repo as
[RESULTS-2026-07-29.md](https://github.com/yarrasys/yarramate/blob/main/docs/research/context-benchmark/RESULTS-2026-07-29.md);
this repo exists so every number there can be spot-checked against its
source run.

```text
sweep-2026-07-29/            # the headline sweep: 4 repos × A/B/C × 2 tiers, 164 runs
  SWEEP-REPORT.md            # synthesis incl. FINAL human-adjudicated section
  <repo>/DRAFT-ADJUDICATION.md      # LLM-drafted advisory verdicts (non-authoritative)
  <repo>/adjudication-final.jsonl   # authoritative human rulings (adjudicatedBy/At per entry)
  <repo>/<tier>/runs.jsonl          # per-run records: condition, task, exit, tokens, cost
  <repo>/<tier>/scores.jsonl        # deterministic gate results
  <repo>/<tier>/.../<condition>/<task>/   # prompt.txt, transcript.json, diff.patch, inject.json (C)
pilot-2026-07-29/            # the sizing pilot (miniflux, A/B) + its report and adjudication
  invalid-attempt-1/         # first pilot attempt, kept for honesty: contaminated by
                             # user-level agent config leaking into runs (see WHY-INVALID.md)
```

Ground rules these artifacts were produced under: the task suite was frozen
before any run; condition instructions are verbatim-identical between fresh
and falsified-model runs; no LLM verdict feeds the headline numbers — the
`adjudication-final.jsonl` files carry the human rulings and the policy they
were made under is recorded in the report. Subject repositories are analyzed
at pinned commits recorded in each suite file; repo clones themselves are
omitted here (reconstruct any workdir with `git clone <source> && git
checkout <sha>` and the recorded diff).

Negative and null results are part of the record, as is the quarantined
invalid attempt — benchmarks that only publish their clean runs aren't
telling you much.
