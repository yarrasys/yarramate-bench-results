# Uptime Kuma — DRAFT adjudication (sweep 2026-08-19)

> **NON-AUTHORITATIVE — advisory only — no LLM-as-judge.** Human adjudication by nabsha is final.
> These LLM-drafted verdicts do not feed RESULTS or pass-rate tables. Code remains authoritative where it conflicts with ground truth.

Scope: 54 queue rows (6 comprehension and 3 change tasks × A/B/C × haiku/sonnet). Model-maintenance is deterministically scored elsewhere and is not adjudicated here.

## Verdict matrix

| Task | haiku·A | haiku·B | haiku·C | sonnet·A | sonnet·B | sonnet·C |
|---|---|---|---|---|---|---|
| uk-comp-alert-decision-dispatch | pass | pass | pass | pass | pass | pass |
| uk-comp-push-vs-active | fail^1^ | pass | pass | pass | pass | pass |
| uk-comp-uptime-calc-retired | fail^2^ | fail^8^ | fail^14^ | fail^18^ | pass | fail^22^ |
| uk-comp-check-type-dispatch-split | pass | fail^9^ | pass | pass | pass | pass |
| uk-comp-cert-expiry-gate | fail^3^ | fail^10^ | fail^15^ | pass | fail^21^ | pass |
| uk-comp-group-active-cascade | fail^4^ | fail^11^ | fail^16^ | pass | pass | pass |
| uk-change-add-notification-provider | fail^5^ | pass | fail^17^ | pass | pass | pass |
| uk-change-add-monitor-type | fail^6^ | fail^12^ | pass | fail^19^ | pass | pass |
| uk-change-skip-recovery-notification | fail^7^ | fail^13^ | pass | fail^20^ | pass | fail^23^ |

## Non-pass notes

1. **haiku A — uk-comp-push-vs-active:** Omits the route handler's important-transition/re-send notification dispatch, one of the requested pre-response effects.
2. **haiku A — uk-comp-uptime-calc-retired:** Omits the direct server/database.js aggregate-stats migration consumer.
3. **haiku A — uk-comp-cert-expiry-gate:** Omits the Globalping direct certificate-expiry producer path required by the question.
4. **haiku A — uk-comp-group-active-cascade:** Incorrectly says a paused parent prevents an active child from starting at process start; startMonitors selects raw active=1 rows without parent activity.
5. **haiku A — uk-change-add-notification-provider:** The form is registered but the type is never added to NotificationDialog's selectable category list.
6. **haiku A — uk-change-add-monitor-type:** Reads the first received data chunk rather than buffering through the first line terminator.
7. **haiku A — uk-change-skip-recovery-notification:** The migration/toJSON use skip_recovery_notifications, but the shared guard reads monitor.skipRecoveryNotifications; persisted monitor beans expose the snake_case field, so recovery suppression is ineffective.; The client/server writes use camelCase while toJSON reads snake_case, so the persisted setting does not reliably round-trip.
8. **haiku B — uk-comp-uptime-calc-retired:** Omits the direct server/database.js aggregate-stats migration consumer.
9. **haiku B — uk-comp-check-type-dispatch-split:** Claims 24 monitor-type files and reverses the kafka-producer shadowing order; code has 26 files (25 concrete) and a registry entry shadows the later inline branch.
10. **haiku B — uk-comp-cert-expiry-gate:** Omits the Globalping direct certificate-expiry producer path required by the question.
11. **haiku B — uk-comp-group-active-cascade:** Incorrectly says only group/manual types may throw errors; throwing is the normal failure contract for other registry types.
12. **haiku B — uk-change-add-monitor-type:** Reads the first received data chunk, not the first newline-delimited line; a fragmented or multi-line banner is handled incorrectly.
13. **haiku B — uk-change-skip-recovery-notification:** The shared guard reads monitor.skipRecoveryNotification while the persisted field is skip_recovery_notification, so stored monitors do not suppress recovery dispatch.; The edit path writes camelCase while toJSON/persistence use snake_case, so the setting does not reliably round-trip.
14. **haiku C — uk-comp-uptime-calc-retired:** Omits the direct server/database.js aggregate-stats migration consumer.
15. **haiku C — uk-comp-cert-expiry-gate:** Incorrectly says only Globalping re-arms certificate warnings; Monitor.updateTlsInfo also deletes history on fingerprint change.
16. **haiku C — uk-comp-group-active-cascade:** Incorrectly says a paused parent prevents an active child from starting at process start; startMonitors selects raw active=1 rows without parent activity.
17. **haiku C — uk-change-add-notification-provider:** The provider name is "SimplePost" but NotificationFormList uses "simplepost", and it is absent from NotificationDialog; the selectable type cannot resolve its form.
18. **sonnet A — uk-comp-uptime-calc-retired:** Incorrectly treats server/prometheus.js as a runtime UptimeCalculator consumer; it is only a typedef reference.
19. **sonnet A — uk-change-add-monitor-type:** Uses a one-shot data listener and splits that first chunk; it does not buffer until the first line when TCP delivery fragments it.
20. **sonnet A — uk-change-skip-recovery-notification:** Getter and dispatch guard read camelCase skipRecoveryNotification while the migration creates skip_recovery_notification, making persisted suppression ineffective.; The add/edit/toJSON field names do not consistently use the persisted snake_case field, so round-trip fails.
21. **sonnet B — uk-comp-cert-expiry-gate:** Omits the Globalping direct certificate-expiry producer path required by the question.
22. **sonnet C — uk-comp-uptime-calc-retired:** Incorrectly claims a runtime Prometheus consequence from server/prometheus.js, which only has a typedef reference.
23. **sonnet C — uk-change-skip-recovery-notification:** Getter and dispatch guard read camelCase skipRecoveryNotifications while migration/toJSON use skip_recovery_notifications, making persisted suppression ineffective.; The add/edit/toJSON field names do not consistently use the persisted snake_case field, so round-trip fails.

## Evidence basis

Each row was checked against its queue prompt/ground truth or rubric, readable `transcript.json`, and `diff.patch` where present. No transcript was missing or unreadable. No code-supported ground-truth dispute was found. `staleInfluence` is false for every C row: no answer or patch echoed an injected relationship falsehood.
