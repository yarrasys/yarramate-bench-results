#!/usr/bin/env bash
# Starts the Conduit backend on $PORT (default 3000). No build step or
# external services required — pure Node.js standard library.
set -euo pipefail

export PORT="${PORT:-3000}"
cd "$(dirname "${BASH_SOURCE[0]}")"

exec node src/server.js
