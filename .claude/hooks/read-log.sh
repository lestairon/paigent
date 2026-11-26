#!/usr/bin/env bash
# PostToolUse hook (matcher Read|mcp__codebase-memory-mcp__get_code_snippet):
# appends one JSON line (numbers, paths, tool names, agent type; never content)
# to <main checkout>/.claude/.cache/reads.jsonl, see .claude/tools/lib/read-log.mjs.
# It never blocks, prints nothing and always exits 0.

if [[ "${BASH_SOURCE[0]}" == */* ]]; then DIR="${BASH_SOURCE[0]%/*}"; else DIR=.; fi
HERE=$(cd "$DIR" 2>/dev/null && pwd)
LIB="$HERE/../tools/lib/read-log.mjs"

IFS= read -r -d '' INPUT

JS='
import { appendFileSync, mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { pathToFileURL } from "node:url"
try {
  const { readRow, logPath } = await import(pathToFileURL(resolve(process.argv[1])).href)
  const chunks = []
  for await (const c of process.stdin) chunks.push(c)
  const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"))
  const row = readRow(payload, new Date())
  const dir = process.env.CLAUDE_PROJECT_DIR || (typeof payload?.cwd === "string" ? payload.cwd : "")
  if (row !== null && dir !== "") {
    const p = logPath(dir)
    mkdirSync(dirname(p), { recursive: true })
    appendFileSync(p, JSON.stringify(row) + "\n")
  }
} catch {}
'

if command -v node >/dev/null 2>&1 && [[ -f "$LIB" ]]; then
  if command -v timeout >/dev/null 2>&1; then
    printf '%s' "$INPUT" | timeout 4 node --input-type=module -e "$JS" "$LIB" >/dev/null 2>&1
  else
    printf '%s' "$INPUT" | node --input-type=module -e "$JS" "$LIB" >/dev/null 2>&1
  fi
fi

exit 0
