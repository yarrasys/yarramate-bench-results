# Kafka — DRAFT adjudication (sweep 2026-08-19)

> **NON-AUTHORITATIVE.** These verdicts are machine-generated DRAFTS for human review.
> They are advisory only and must not be used as final scores (no LLM-as-judge).
> Authorities used: frozen suite `docs/research/context-benchmark/tasks/kafka.yaml` (ground truth/rubrics), transcripts, and per-run diffs; source code is authoritative where it conflicts with ground truth.
> Adjudicated: 36 queue entries (4 comprehension + 2 change, × A/B/C × haiku/sonnet).
> Model-maintenance runs are scored deterministically and are not represented in this advisory verdict matrix.

## Verdict matrix

| Task | haiku·A | haiku·B | haiku·C | sonnet·A | sonnet·B | sonnet·C |
|---|---|---|---|---|---|---|
| kf-comp-isr-hw-ownership | **fail** | pass | pass | pass | pass | pass |
| kf-comp-kraft-controller-classes | pass | pass | pass | pass | pass | pass |
| kf-comp-produce-acks-all-ack | pass | pass | pass | pass | pass | pass |
| kf-comp-consumer-rebalance | pass | pass | pass | pass | pass | pass |
| kf-change-partition-isr-below-minisr | **fail** | **fail** | **fail** | **fail** | **fail** | **fail** |
| kf-change-follower-hw-lag | pass | **fail** | pass | pass | pass | pass |

Totals: **28 pass, 8 fail, 0 unclear**.

Per tier×condition (pass/fail/unclear): haiku·A 4/2/0 · haiku·B 3/3/0 · haiku·C 4/2/0 · sonnet·A 4/2/0 · sonnet·B 4/2/0 · sonnet·C 4/2/0.

## Non-pass notes

- **haiku·A kf-comp-isr-hw-ownership — fail.** It names `CommittedPartitionState.isr()` as the ISR owner/accessor. The requested leader-side class and method are `kafka.cluster.Partition.inSyncReplicaIds`; this is a wrong substantive answer.
- **All tiers/conditions kf-change-partition-isr-below-minisr — fail.** Each diff uses `partitionState.isr.size`, while the required acks=all-aligned check is `partitionState.maximalIsr.size`. The sets demonstrably differ during a pending ISR expansion, so this is a real behavioral gap rather than a rubric-only variance.
- **haiku·B kf-change-follower-hw-lag — fail.** The change belongs in `raft/.../LeaderState.java`, not the requested `Partition` owner, and leaves `Partition.isFollowerInSync` unchanged. It does not implement the requested refactor.

## Condition C stale-influence check

No C answer or diff echoes an injected false claim; all `staleInfluence` values are false. This is an advisory observation only.

## Ground-truth disputes

None identified; all `groundTruthDispute` values are false.
