#!/usr/bin/env bash
# PreToolUse hook (matcher Bash): no cargo in the worktree of a live paid run.
# Reads the hook JSON on stdin. When tool_input.command runs cargo (see
# .claude/tools/lib/cargo-gate.mjs) it finds the run marker with
# `run-marker.mjs where` (cwd CLAUDE_PROJECT_DIR, else the payload cwd), checks
# that the marker's pid is alive, and prints a permissionDecision of "deny"
# (cargo would run inside the live run's worktree) or "ask" (the marker is
# unreadable or stale, or the directory cannot be told); otherwise it prints
# nothing. It always exits 0.
#
# It fails closed: if node is missing, times out or cannot read the JSON, and
# the raw input mentions cargo, it asks anyway. Only shell builtins are used
# before node runs, so an empty PATH still works.

# Absolute, so the hook works whether it is called by a relative or absolute
# path (cd and pwd are builtins).
if [[ "${BASH_SOURCE[0]}" == */* ]]; then DIR="${BASH_SOURCE[0]%/*}"; else DIR=.; fi
HERE=$(cd "$DIR" 2>/dev/null && pwd)
LIB="$HERE/../tools/lib/cargo-gate.mjs"
MARKER="$HERE/../tools/run-marker.mjs"

IFS= read -r -d '' INPUT

ask() {
  printf '%s\n' "{\"hookSpecificOutput\":{\"hookEventName\":\"PreToolUse\",\"permissionDecision\":\"ask\",\"permissionDecisionReason\":\"No cargo in a live run's worktree: $1\"}}"
}

# Prints the decision JSON for deny or ask, nothing for allow, and exits 3
# when the input cannot be read as a hook payload.
JS='
import { readFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
const { cargoDecision, parseMarker, hasCargo } = await import(pathToFileURL(resolve(process.argv[1])).href)
let payload
try {
  payload = JSON.parse(readFileSync(0, "utf8"))
} catch {
  process.exit(3)
}
const command = payload?.tool_input?.command
const cwd = typeof payload?.cwd === "string" ? payload.cwd : undefined
if (typeof command !== "string" || !hasCargo(command)) process.exit(0)

let marker
const where = spawnSync(process.execPath, [resolve(process.argv[2]), "where"], {
  cwd: process.env.CLAUDE_PROJECT_DIR || cwd,
  encoding: "utf8",
  timeout: 2000,
})
const path = where.status === 0 ? where.stdout.trim() : ""
if (path === "") {
  marker = { kind: "bad", why: "the run marker could not be located" }
} else {
  let text = null
  try {
    text = readFileSync(path, "utf8")
  } catch (e) {
    if (e?.code !== "ENOENT") marker = { kind: "bad", why: `the run marker could not be read (${e?.code ?? "error"})` }
  }
  if (marker === undefined) marker = text === null ? { kind: "none" } : parseMarker(text)
}
if (marker.kind === "live") {
  try {
    process.kill(marker.pid, 0)
  } catch (e) {
    if (e?.code !== "EPERM") marker = { ...marker, kind: "dead" }
  }
}

const r = cargoDecision({ command, cwd, home: process.env.HOME, marker })
if (r.decision === "deny" || r.decision === "ask") {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: r.decision,
    permissionDecisionReason: `No cargo in a live run\x27s worktree: ${r.why}`,
  } }) + "\n")
}
'

if command -v node >/dev/null 2>&1 && [[ -f "$LIB" && -f "$MARKER" ]]; then
  if command -v timeout >/dev/null 2>&1; then
    OUT=$(printf '%s' "$INPUT" | timeout 4 node --input-type=module -e "$JS" "$LIB" "$MARKER" 2>/dev/null)
  else
    OUT=$(printf '%s' "$INPUT" | node --input-type=module -e "$JS" "$LIB" "$MARKER" 2>/dev/null)
  fi
  STATUS=$?
  if [[ $STATUS -eq 0 ]]; then
    [[ -n "$OUT" ]] && printf '%s\n' "$OUT"
    exit 0
  fi
fi

if [[ "$INPUT" == *cargo* ]]; then
  ask "the input mentions cargo and could not be checked"
fi

exit 0
