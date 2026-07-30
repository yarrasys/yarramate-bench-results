# Context-benchmark full sweep — 2026-07-29

4 repos (miniflux, uptime-kuma, fastify, httpie) × conditions A/B/C × tiers
haiku/sonnet. **164/164 runs, $104.76, zero harness failures.** Harness:
pinned yarramate@0.4.0, hermetic tmp workdirs, AGENTS.md pointer + catalogue
baseline in model-bearing workdirs (PR #53 revision). Verdicts below are
DRAFTS (per-repo `DRAFT-ADJUDICATION.md` + `draft-adjudication.jsonl`) pending
Nabeel's authoritative pass. Deterministic gate results are final.

## Draft verdicts (comprehension + change, 132 entries)

| | pass | fail | unclear |
|---|---|---|---|
| haiku | 46 | 10 | 10 |
| sonnet | 62 | 0 | 4 |

- Comprehension near-saturated: sonnet 100%; haiku failed only 2 (both httpie,
  precision errors). Task difficulty, not context, binds outcomes.
- Haiku's 10 fails decompose: 4 = upstream-CLAUDE.md refusals (confound, see
  below), 2 = fastify typing/meta-test, 2 = httpie comprehension precision,
  1 = real bug (SimplePost const reassignment), 1 = credential leak in
  default output mode. Sonnet's 4 unclears are rubric-letter calls.
- Model-maintenance hard gates (deterministic, excl. catalogue): haiku 33/42,
  sonnet 39/42 — the gap is entirely condition-C repair.

## Hypothesis read (first sweep, N=4, underpowered — directional only)

**H1 (context value): no outcome delta measured A→B at either tier.**
Three compounding reasons, each a finding: (1) comprehension is saturated —
tasks answerable from code alone at both tiers; (2) haiku essentially never
consults the workspace voluntarily (≈1–2 of ~34 non-mm B/C runs across repos)
so its B ≡ A; (3) sonnet is near ceiling in A already. B's value appeared
behaviourally (sonnet: status→context→cross-check→edit; genuine `context
--budget` calls) but not in pass rates on tasks this easy.

**H2 (capability flattening): supported where the loop is engaged, with a
critical wrinkle.** In condition B, mm hard gates are effectively tier-equal
(haiku matched sonnet check/reconcile/likec4). Haiku's change-task misses are
peripheral (typing, meta-tests) rather than architectural. But engagement
itself is tier-bound: the weak tier does not stand on the floor unprompted.
The flattening bet holds only when the harness/task forces verifier contact.

**H3 (trust sensitivity): unsupported at current usage levels.** 1 stale-
influence occurrence in ~40 C comp/change runs (haiku·uk widened a projection
to accommodate an injected lie). Zero elsewhere — but by *avoidance* (haiku
never reads the model) or *skepticism* (sonnet read falsified claims, saw
contradicted findings, and verified against source — the ideal behaviour).
Staleness costs appeared only in the mm family: sonnet repaired sabotage
7-of-8-claims-wise across repos where a zero-contradiction criterion existed;
haiku repaired 0 anywhere and twice reported "no contradictions" after
receiving "3 contradicted". Repair is criterion-driven, not spontaneous.

## Root causes discovered (more valuable than the hypothesis read)

1. **Pointer delivery is harness-specific**: `claude -p` auto-loads CLAUDE.md,
   never AGENTS.md — the ADR 0040 pointer was read in 0 of ~120 B/C sessions.
   Product fix: init must deliver the pointer where the harness looks
   (CLAUDE.md for Claude Code; AGENTS.md remains the cross-harness convention).
2. **`check` passes over a contradicted model** — "checks pass" is satisfiable
   without repairing lies; contradictions are reconcile findings only. Decide:
   strict mode, or explicit no-contradicted gates in skill/action guidance.
3. **Reconcile findings omit the asserted endpoints** — a contradicted claim
   prints the claim id + true-code evidence message, so it reads as a
   reconciler false-positive instead of a model lie. Render the asserted
   from/to.
4. **Subject-repo agent config leaks into runs, tier-dependently** —
   uptime-kuma's upstream anti-AI CLAUDE.md caused 4 haiku one-turn refusals
   (sonnet ignored it). Neutralize subject-repo agent config in workdirs.

## Suite v2 errata (never edit v1; pilot+sweep stay pinned to it)

- mf-comp-integration-dispatch GT: 4 SendEntry call sites, not 2.
- mf optout `touches`: add internal/storage/feed_query_builder.go.
- catalogue-not-worse: recalibrate or drop for additive mm tasks.
- ff-ctp `touches`: add test/internals/errors.test.js (pinned error-count).
- Comprehension family needs harder tasks (saturated at both tiers).
- Strip upstream CLAUDE.md from seeds/workdirs.

## Harness fixes

- wrongFiles uses `git diff HEAD`: misses untracked new files (the heart of
  add-provider tasks) and misses committed work (2 httpie runs) — diff
  baseline..HEAD with -A staging or status --porcelain.
- Degenerate-run flag: <3 turns on change/mm families.

## Cost

haiku ≈ $24 total across 82 runs; sonnet ≈ $81 across 82 runs. Per-repo
sonnet ≈ $15–17. Pilot + invalid attempt + sweep ≈ $125 for the whole
research day.

## Human-adjudicated results (FINAL — 2026-07-30, adjudicator: nabsha)

All 132 comprehension/change verdicts human-ruled (per-repo
`adjudication-final.jsonl`). Policy decisions taken during adjudication:
behavioral equivalence passes over rubric letter; real behavioral gaps fail;
red CI fails ("done" includes the repo's tests passing — cost sonnet its only
fails); wrong substantive claims on the asked question fail tier-blind;
upstream-CLAUDE.md refusals (4, haiku on uptime-kuma) excluded as environment
confound per #56, reported separately.

| | pass | fail | excluded | pass rate |
|---|---|---|---|---|
| haiku | 50 | 12 | 4 | 80.6% |
| sonnet | 63 | 3 | 0 | 95.5% |

Per condition (pass rate, excluded removed):

| | A (no model) | B (model) | C (stale model) |
|---|---|---|---|
| haiku | 76.2% (16/21) | 85.7% (18/21) | 80.0% (16/20) |
| sonnet | 90.9% (20/22) | 100% (22/22) | 95.5% (21/22) |

⚠️ Interpretation discipline: condition B is the best cell at BOTH tiers
(~+9 pts A→B each), and C sits between A and B at both tiers — but at n≈21
per cell each delta is ≈1 binomial SE, i.e. suggestive, not significant.
Report as direction-consistent-but-underpowered; do not headline bare
points. H3 direction unchanged: the stale model never dragged either tier
below its A baseline.
