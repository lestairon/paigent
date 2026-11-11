#!/usr/bin/env bash
# SessionStart hook: prints the backlog digest (backlog-check.mjs --summary) so
# every session opens knowing the current step, what is running and what is
# next. SessionStart stdout is added to the session's context.
#
# --summary prints at most 8 lines, runs no git, writes nothing and exits 0.
# This script degrades quietly: no set -e, only shell builtins before the
# guard, stderr discarded, and an unconditional exit 0, so a branch without the
# tool, or a machine without node, never fails session start.

HERE="${BASH_SOURCE[0]%/*}"
TOOL="$HERE/../tools/backlog-check.mjs"

if command -v node >/dev/null 2>&1 && [[ -f "$TOOL" ]]; then
  if command -v timeout >/dev/null 2>&1; then
    timeout 8 node "$TOOL" --summary 2>/dev/null || true
  else
    node "$TOOL" --summary 2>/dev/null || true
  fi
fi

exit 0
