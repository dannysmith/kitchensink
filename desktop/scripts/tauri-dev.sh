#!/usr/bin/env bash
# `bun run tauri:dev`: runs `tauri dev` as Kitchen Sink Dev, a separate app from
# the installed one, with a window title that names the branch. On macOS it also
# copies the output (Vite, Cargo and the app's own) to tauri-dev.log in the dev
# app's log folder, and replaces that file on each run.
set -euo pipefail
cd "$(dirname "$0")/.."

branch=$(git branch --show-current)
export KITCHENSINK_DEV_TITLE="Kitchen Sink (Dev · ${branch:-detached})"

args=(--config src-tauri/tauri.dev.conf.json "$@")
if [[ "$(uname)" != Darwin ]]; then
  exec tauri dev "${args[@]}"
fi

log_dir="$HOME/Library/Logs/is.danny.kitchensink.desktop.dev"
mkdir -p "$log_dir"

# Output goes through tee, so colours have to be forced on for the terminal
CARGO_TERM_COLOR=always FORCE_COLOR=1 tauri dev "${args[@]}" 2>&1 |
  tee "$log_dir/tauri-dev.log"
