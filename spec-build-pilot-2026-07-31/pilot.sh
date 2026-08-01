#!/usr/bin/env bash
# N=1 pilot, all three arms at Sonnet. Sequential; each phase logs a marker
# line so the monitor can report progress. Hermetic: everything under the
# scratchpad (path-injection lesson from pilot-2026-07-29).
set -uo pipefail
export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"

PILOT="$(cd "$(dirname "$0")" && pwd)"
RUNNER=/Users/nabsha/work/yarrasys/projects/yarramate/docs/research/context-benchmark/spec-build/runner
OUT="$PILOT/out"
TC="$PILOT/toolchain/node_modules/.bin"
HARNESS='claude -p --model sonnet --output-format json --dangerously-skip-permissions --setting-sources project'

phase() {
  echo "=== PHASE $1 start $(date -u +%H:%M:%SZ) ==="
}
finish() {
  echo "=== PHASE $1 exit=$2 $(date -u +%H:%M:%SZ) ==="
}

phase "design-A"
node "$RUNNER/run-design.mjs" --arm A --run 1 --out "$OUT" --harness "$HARNESS"
finish "design-A" $?

phase "design-B"
node "$RUNNER/run-design.mjs" --arm B --run 1 --out "$OUT" --toolchain "$TC" --harness "$HARNESS"
finish "design-B" $?

phase "derive-C"
node "$RUNNER/derive-arm-c.mjs" --run 1 --out "$OUT" --toolchain "$TC"
finish "derive-C" $?

phase "build-A"
node "$RUNNER/run-build.mjs" --arm A --run 1 --out "$OUT" --harness "$HARNESS"
finish "build-A" $?

phase "build-B"
node "$RUNNER/run-build.mjs" --arm B --run 1 --out "$OUT" --toolchain "$TC" --harness "$HARNESS"
finish "build-B" $?

phase "build-C"
node "$RUNNER/run-build.mjs" --arm C --run 1 --out "$OUT" --toolchain "$TC" --harness "$HARNESS"
finish "build-C" $?

echo "=== PILOT COMPLETE $(date -u +%H:%M:%SZ) ==="
