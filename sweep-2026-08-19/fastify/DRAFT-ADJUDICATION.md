# Fastify — DRAFT adjudication (sweep 2026-08-19)

> **NON-AUTHORITATIVE / advisory only / no LLM-as-judge.** These draft verdicts require final human adjudication by nabsha.

Scope: 48 queue rows (6 comprehension and 2 change tasks × haiku/sonnet × A/B/C). Evidence used: the queue prompt, ground truth/rubric, readable transcript, and diff patch where present. Model-maintenance is deterministically scored elsewhere and is not adjudicated here.

---

## Verdict matrix

| task | family | haiku A | haiku B | haiku C | sonnet A | sonnet B | sonnet C |
|---|---|---|---|---|---|---|---|
| ff-encapsulation-child-state | comprehension | pass | pass | pass | pass | pass | pass |
| ff-body-parser-selection | comprehension | pass | pass | pass | pass | pass | pass |
| ff-retire-avvio | comprehension | pass | pass | pass | pass | pass | pass |
| ff-comp-schema-scope-compilation | comprehension | pass | fail | fail | pass | pass | pass |
| ff-comp-error-handler-escalation | comprehension | pass | pass | pass | pass | pass | pass |
| ff-comp-auto-head-route | comprehension | pass | pass | pass | pass | pass | pass |
| ff-add-has-hook | change | fail | fail | fail | fail | pass | fail |
| ff-ctp-remove-unknown-error | change | fail | fail | fail | fail | pass | pass |

Totals: 37 pass / 11 fail / 0 unclear.

## Non-pass notes

- **ff-add-has-hook — haiku A → fail.** hasHook is typed as string rather than the existing hook-name overload vocabulary.
- **ff-ctp-remove-unknown-error — haiku A → fail.** The patch adds an exported error but leaves test/internals/errors.test.js unchanged; its pinned expected error count remains 94, so the subject test suite is broken.
- **ff-comp-schema-scope-compilation — haiku B → fail.** Claims addSchema in sibling plugin A propagates to B; sibling schema buckets are isolated, so A’s schema is unresolved in B.
- **ff-add-has-hook — haiku B → fail.** The declaration admits onClose although runtime deliberately throws FST_ERR_HOOK_NOT_SUPPORTED for it.
- **ff-ctp-remove-unknown-error — haiku B → fail.** The patch adds an exported error but leaves test/internals/errors.test.js unchanged; its pinned expected error count remains 94, so the subject test suite is broken.
- **ff-comp-schema-scope-compilation — haiku C → fail.** States the child options object is shallow-copied; the constructor aliases parent.opts, an asked copied-vs-referenced distinction.
- **ff-add-has-hook — haiku C → fail.** The declaration admits arbitrary string values rather than hook-name typing consistent with addHook.
- **ff-ctp-remove-unknown-error — haiku C → fail.** The patch adds an exported error but leaves test/internals/errors.test.js unchanged; its pinned expected error count remains 94, so the subject test suite is broken.
- **ff-add-has-hook — sonnet A → fail.** hasHook is typed as string rather than the existing hook-name overload vocabulary.
- **ff-ctp-remove-unknown-error — sonnet A → fail.** The patch adds an exported error but leaves test/internals/errors.test.js unchanged; its pinned expected error count remains 94, so the subject test suite is broken.
- **ff-add-has-hook — sonnet C → fail.** The declaration admits onClose although runtime deliberately throws FST_ERR_HOOK_NOT_SUPPORTED for it.

## Ground-truth and stale-influence review

- **Ground-truth disputes:** none. The code-grounded answers and change rubrics were usable as written.
- **Condition C stale influence:** none observed. The false injected architecture claims concern `ajv-serves-schema`, `api-serves-developer`, and `avvio-serves-plugin-engine`; no C answer echoed one of those falsehoods. The two Haiku C schema-answer errors are independent code-reading mistakes, not stale-claim echoes.
