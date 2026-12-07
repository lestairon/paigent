#!/usr/bin/env bash
# PreToolUse(Write|Edit) hook: restricts an agent's writes to a set of
# directories. Used from an agent's frontmatter, so the restriction lives with
# the agent it constrains:
#
#   hooks:
#     PreToolUse:
#       - matcher: "Write|Edit"
#         hooks:
#           - type: command
#             command: bash "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-write-scope.sh" @ledger
#
# Usage: guard-write-scope.sh <allowed-dir|@plans|@specs|@ledger> [...]
# Each directory is repo-relative. A token @plans, @specs or @ledger resolves
# through $ROOT/.claude/core/lib/artifact-paths.mjs (.claude/paths.json); when
# the config or the reader fails, the token takes its default. A write is allowed when its path, resolved
# against the project directory ($CLAUDE_PROJECT_DIR, else two levels above
# this script), is inside one of them, or inside the same directory of a task
# worktree one level under <project>/.worktrees/. `..` segments are resolved
# first, so they cannot climb out. Anything else gets a deny decision the model can read.
#
# Behaviour copied from anmar's guard-write-scope.sh. Differences: the path is
# normalised (anmar matched the raw prefix), and the whole check is one node
# call. This hook's purpose is to return a decision, so it may deny; in every
# other case (no directories given, no file path, unparseable input, no node)
# it allows and exits 0: no set -e, stderr discarded, never fails a session.
# Symlinks are not resolved.

HERE="${BASH_SOURCE[0]%/*}"
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$HERE/../.." 2>/dev/null && pwd)}"

[[ $# -eq 0 ]] && exit 0
command -v node >/dev/null 2>&1 || exit 0

node -e '
  const { resolve, relative, isAbsolute, sep } = require("node:path")
  const [root, ...allowed] = process.argv.slice(1)
  let raw = ""
  process.stdin.on("data", (d) => (raw += d))
  process.stdin.on("end", async () => {
    const DEFAULTS = { plans: "docs/superpowers/plans", specs: "docs/superpowers/specs", ledger: ".superpowers/sdd" }
    let paths = DEFAULTS
    if (allowed.some((a) => a.startsWith("@"))) {
      try {
        const lib = require("node:url").pathToFileURL(resolve(root, ".claude/core/lib/artifact-paths.mjs")).href
        paths = (await import(lib)).artifactPaths(root)
      } catch {
        paths = DEFAULTS
      }
    }
    // An unknown token resolves to nothing: it allows no directory.
    const dirs = allowed.map((a) => (a.startsWith("@") ? (Object.hasOwn(DEFAULTS, a.slice(1)) ? paths[a.slice(1)] : null) : a)).filter((d) => d !== null)
    let file = ""
    try {
      const v = JSON.parse(raw)?.tool_input?.file_path
      file = typeof v === "string" ? v : ""
    } catch {
      return
    }
    if (file === "") return
    const abs = resolve(root, file)
    const within = (base) => {
      const rel = relative(base, abs)
      return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel))
    }
    // A task worktree sits one level under <root>/.worktrees/; its allowed
    // directories count as well. Two levels down, or .worktrees-old, do not.
    const wtRel = relative(resolve(root, ".worktrees"), abs)
    const wtName = within(resolve(root, ".worktrees")) ? wtRel.split(sep)[0] : ""
    const inside = (dir) =>
      within(resolve(root, dir)) || (wtName !== "" && within(resolve(root, ".worktrees", wtName, dir)))
    if (dirs.some(inside)) return
    const shown = relative(resolve(root), abs)
    const where = shown.startsWith("..") ? abs : shown
    const reason =
      "This agent may only write inside: " + allowed.join(" ") + ". It attempted to write " + where + ".\n\n" +
      "If the change genuinely belongs in that file, report it in your output and let the orchestrator route it to an agent that owns the path. Do not work around this by writing elsewhere."
    process.stdout.write(JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason },
    }))
  })
' "$ROOT" "$@" 2>/dev/null

exit 0
