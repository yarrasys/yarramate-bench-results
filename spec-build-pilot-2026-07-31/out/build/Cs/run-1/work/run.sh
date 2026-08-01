#!/usr/bin/env bash
# Starts the Conduit backend on $PORT (default 3000). No prior manual steps
# required: the server is pure Node.js standard library, no install step.
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PORT="${PORT:-3000}"
exec node "$DIR/src/server.js"
