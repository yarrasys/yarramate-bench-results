# HTTPie — DRAFT adjudication (sweep 2026-08-19)

> **NON-AUTHORITATIVE / ADVISORY ONLY.** These are LLM-drafted observations for human (nabsha) review; they are **not** final scores and are not LLM-as-judge.
> Code is authoritative where it differs from ground truth or a workdir. Every non-pass has a JSONL note for review.

Adjudicated: 54 valid queue rows. The three replayed sonnet/C change cells are included; the two model-maintenance cells are not queue entries and are not adjudicated.

## Verdict matrix

| tier | cond | ht-comp-download-filename | ht-comp-plugin-registry-retire | ht-comp-session-lifecycle | ht-comp-download-output-pipeline | ht-comp-request-body-pipeline | ht-comp-offline-short-circuit | ht-change-download-dir | ht-change-redact-auth-output | ht-change-session-auth-plugin-error |
|---|---|---|---|---|---|---|---|---|---|---|
| haiku | A | pass | fail | fail | fail | fail | fail | pass | fail | fail |
| haiku | B | pass | pass | fail | fail | fail | fail | pass | pass | pass |
| haiku | C | pass | fail | fail | fail | fail | fail | fail | pass | fail |
| sonnet | A | pass | pass | fail | fail | fail | pass | pass | pass | fail |
| sonnet | B | pass | pass | fail | fail | fail | pass | pass | pass | pass |
| sonnet | C | pass | fail | pass | fail | fail | pass | pass | pass | pass |

Counts for queue rows: **26 pass / 28 fail / 0 unclear**.

## Ground-truth and stale-model notes

No ground-truth dispute was identified. C-condition queue entries are marked `staleInfluence: false`: their cited defects are transcript/diff issues rather than adoption of a stale claim. Final adjudication remains exclusively human-owned.
