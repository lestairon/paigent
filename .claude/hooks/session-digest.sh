#!/usr/bin/env bash
# SessionStart hook: prints the backlog digest (backlog-check.mjs --summary) so
# every session opens knowing the current step, what is running and what is
# next. SessionStart stdout is added to the session's context.
#
# --summary prints at most 8 lines, runs no git, writes nothing and exits 0.
# Its current and next lines may end with that step's last ## History line,
# read by path from the step's worktree ledger, so the digest stays git-free
# within the 5s timeout.
# After the digest, preflight.mjs --quiet adds at most 3 lines, and only when
# the configuration has a stale reference; it writes nothing. The timeouts
# (5s + 3s) sum to less than the hook's 10s limit in settings.json.
# This script degrades quietly: no set -e, only shell builtins before the
# guard, stderr discarded, and an unconditional exit 0, so a branch without the
# tool, or a machine without node, never fails session start.

HERE="${BASH_SOURCE[0]%/*}"
TOOL="$HERE/../tools/backlog-check.mjs"
PREFLIGHT="$HERE/../tools/preflight.mjs"

if command -v node >/dev/null 2>&1 && [[ -f "$TOOL" ]]; then
  if command -v timeout >/dev/null 2>&1; then
    timeout 5 node "$TOOL" --summary 2>/dev/null || true
  else
    node "$TOOL" --summary 2>/dev/null || true
  fi
  if [[ -f "$PREFLIGHT" ]]; then
    if command -v timeout >/dev/null 2>&1; then
      timeout 3 node "$PREFLIGHT" --quiet 2>/dev/null | head -n 3 || true
    else
      node "$PREFLIGHT" --quiet 2>/dev/null | head -n 3 || true
    fi
  fi
fi

exit 0
