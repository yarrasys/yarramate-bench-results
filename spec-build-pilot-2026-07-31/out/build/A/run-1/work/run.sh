#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
export PORT="${PORT:-3000}"

exec node "$DIR/src/server.js"
