# WHY these httpie sonnet·C records were quarantined

Parked-sweep resume rule: prune `exitCode != 0` or `$0.00` cost records
before `--resume`, because resume skips any recorded cell including failed
ones.

On 2026-08-19T04:26Z the last five httpie sonnet·C cells hit Claude Code
session-limit HTTP 429 (`You've hit your session limit · resets 3:40pm
(Australia/Melbourne)`). They are not task outcomes.

| task | exit | turns | cost | transcript |
|---|---:|---:|---:|---|
| ht-change-download-dir | 1 | 47 | $1.3346596000000002 | `/private/tmp/claude-501/-Users-nabsha-work-yarrasys-projects-yarramate/9ce36e6c-28e2-4186-8f65-1ffee74458c5/scratchpad/round-2026-08-19/sweep/out-httpie/httpie/sonnet/C/ht-change-download-dir/transcript.json` |
| ht-change-redact-auth-output | 1 | 1 | $0 | `/private/tmp/claude-501/-Users-nabsha-work-yarrasys-projects-yarramate/9ce36e6c-28e2-4186-8f65-1ffee74458c5/scratchpad/round-2026-08-19/sweep/out-httpie/httpie/sonnet/C/ht-change-redact-auth-output/transcript.json` |
| ht-change-session-auth-plugin-error | 1 | 1 | $0 | `/private/tmp/claude-501/-Users-nabsha-work-yarrasys-projects-yarramate/9ce36e6c-28e2-4186-8f65-1ffee74458c5/scratchpad/round-2026-08-19/sweep/out-httpie/httpie/sonnet/C/ht-change-session-auth-plugin-error/transcript.json` |
| ht-mm-manager-session-store | 1 | 1 | $0 | `/private/tmp/claude-501/-Users-nabsha-work-yarrasys-projects-yarramate/9ce36e6c-28e2-4186-8f65-1ffee74458c5/scratchpad/round-2026-08-19/sweep/out-httpie/httpie/sonnet/C/ht-mm-manager-session-store/transcript.json` |
| ht-mm-update-checker | 1 | 1 | $0 | `/private/tmp/claude-501/-Users-nabsha-work-yarrasys-projects-yarramate/9ce36e6c-28e2-4186-8f65-1ffee74458c5/scratchpad/round-2026-08-19/sweep/out-httpie/httpie/sonnet/C/ht-mm-update-checker/transcript.json` |

`runs.jsonl.pre-quarantine-429` is the unpruned ledger. Replay after 15:40
AEST with `--resume` on this stream only.
