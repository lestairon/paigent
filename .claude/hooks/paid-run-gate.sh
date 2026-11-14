#!/usr/bin/env bash
# PreToolUse hook (matcher Bash): every paid run needs the owner's approval.
# Reads the hook JSON on stdin. When tool_input.command is a paid run (see
# .claude/tools/lib/paid-run.mjs) it prints a permissionDecision of "ask";
# otherwise it prints nothing. It always exits 0.
#
# It fails closed: if node is missing, times out or cannot read the JSON, and
# the raw input mentions run-real.sh, run-worlds.sh or --openrouter, it asks anyway. Only
# shell builtins are used before node runs, so an empty PATH still works.

# Absolute, so the hook works whether it is called by a relative or absolute
# path (cd and pwd are builtins).
if [[ "${BASH_SOURCE[0]}" == */* ]]; then DIR="${BASH_SOURCE[0]%/*}"; else DIR=.; fi
HERE=$(cd "$DIR" 2>/dev/null && pwd)
LIB="$HERE/../tools/lib/paid-run.mjs"

IFS= read -r -d '' INPUT

ask() {
  printf '%s\n' "{\"hookSpecificOutput\":{\"hookEventName\":\"PreToolUse\",\"permissionDecision\":\"ask\",\"permissionDecisionReason\":\"Paid run: $1. Owner approval is required for every paid run.\"}}"
}

# Prints the decision JSON when the command is paid, nothing when it is free,
# and exits 3 when the input cannot be read as a hook payload.
JS='
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
const { isPaidRun } = await import(pathToFileURL(resolve(process.argv[1])).href)
let command
try {
  command = JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command
} catch {
  process.exit(3)
}
const r = isPaidRun(command)
if (r.paid) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "ask",
    permissionDecisionReason: `Paid run: ${r.why}. Owner approval is required for every paid run.`,
  } }) + "\n")
}
'

if command -v node >/dev/null 2>&1 && [[ -f "$LIB" ]]; then
  if command -v timeout >/dev/null 2>&1; then
    OUT=$(printf '%s' "$INPUT" | timeout 4 node --input-type=module -e "$JS" "$LIB" 2>/dev/null)
  else
    OUT=$(printf '%s' "$INPUT" | node --input-type=module -e "$JS" "$LIB" 2>/dev/null)
  fi
  STATUS=$?
  if [[ $STATUS -eq 0 ]]; then
    [[ -n "$OUT" ]] && printf '%s\n' "$OUT"
    exit 0
  fi
fi

if [[ "$INPUT" == *run-real.sh* || "$INPUT" == *run-worlds.sh* || "$INPUT" == *--openrouter* ]]; then
  ask "the input mentions run-real.sh, run-worlds.sh or --openrouter and could not be checked"
fi

exit 0
