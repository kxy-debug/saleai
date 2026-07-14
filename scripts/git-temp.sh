#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORK_TREE_PATH="${WORK_TREE_PATH:-$(cd "$SCRIPT_DIR/.." && pwd)}"
GIT_DIR_PATH="${GIT_DIR_PATH:-$WORK_TREE_PATH/.repo/git}"

git --git-dir="$GIT_DIR_PATH" --work-tree="$WORK_TREE_PATH" "$@"
