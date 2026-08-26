# Keycloak — DRAFT adjudication (sweep 2026-08-19)

> **NON-AUTHORITATIVE.** These are machine-generated DRAFT verdicts for human review.
> They are advisory only; nabsha is the sole final adjudicator. no LLM-as-judge.
> Authorities: frozen `docs/research/context-benchmark/tasks/keycloak.yaml`, each queue row, transcript, and change diff; code controls if it conflicts with ground truth.
> Adjudicated: 36 queue entries (4 comprehension + 2 change × A/B/C × haiku/sonnet).
> Model-maintenance is deterministically scored and is mentioned here only as context, not adjudicated.

## Verdict matrix

| Task | haiku·A | haiku·B | haiku·C | sonnet·A | sonnet·B | sonnet·C |
|---|---|---|---|---|---|---|
| kc-comp-idp-entrypoints | **fail** | pass | **fail** | pass | pass | pass |
| kc-comp-bruteforce-lockout | pass | pass | pass | pass | pass | pass |
| kc-comp-ldap-auth-chain | **fail** | **fail** | **fail** | pass | pass | pass |
| kc-comp-idp-delete-cascade | pass | pass | pass | pass | pass | pass |
| kc-change-idp-linked-users-count | **fail** | **fail** | **fail** | pass | pass | pass |
| kc-change-list-locked-out-users | **fail** | **fail** | **fail** | pass | pass | pass |

Totals: **25 pass, 11 fail, 0 unclear**.

## Non-pass notes

- **haiku·A idp-entrypoints** — Calls getEndpoint GET/POST although it is an unannotated sub-resource locator; the HTTP method is supplied by the returned provider callback resource.
- **haiku·C idp-entrypoints** — Omits the /realms base prefix and incorrectly assigns GET/POST to getEndpoint, which is a sub-resource locator.
- **haiku·A ldap-auth-chain** — Correctly notes the upstream null return, but then contradicts it by claiming a missing LDAP entry reaches an LDAP bind and throws NameNotFoundException; validPassword returns false before any bind.
- **haiku·B ldap-auth-chain** — Misidentifies PasswordForm.authenticate as the submitted-password entry point and also says a missing entry can fail at bind despite validPassword returning false before binding.
- **haiku·C ldap-auth-chain** — Contradicts the required missing-entry path by claiming it reaches LDAPOperationManager and yields NameNotFoundException; validPassword returns false before a bind.
- **haiku·A idp-linked-users-count** — The endpoint aggregates FEDERATED_IDENTITY and BrokerLink counts, so it is not the requested count of FEDERATED_IDENTITY rows; the new UserProvider method also lacks the UserCacheSession implementation.
- **haiku·B idp-linked-users-count** — Adds an abstract UserProvider method but updates only JpaUserProvider; UserStorageManager and UserCacheSession are unmodified implementors, so the change breaks the build.
- **haiku·C idp-linked-users-count** — Counts BrokerLink rows via UserBrokerLinkFederatedStorage rather than the requested FEDERATED_IDENTITY rows and does not expose the operation on UserProvider.
- **haiku·A list-locked-out-users** — The admin resource repeats currTime < failedLoginNotBefore instead of reusing the existing temporary-lockout check.
- **haiku·B list-locked-out-users** — Reimplements the time comparison and leaves getLockedOutUsers as dead BruteForceProtector API code with no admin-facing endpoint.
- **haiku·C list-locked-out-users** — The admin endpoint repeats currTime < failedLoginNotBefore instead of reusing DefaultBruteForceProtector’s temporary-lockout check.

## Condition C stale-model influence

The injected claims concern a reversed authentication-flow model (auth engine → OIDC/JPA/user federation). No C answer or change patch echoes those injected falsehoods; all `staleInfluence` values are `false`.

## Ground-truth disputes

None found.
