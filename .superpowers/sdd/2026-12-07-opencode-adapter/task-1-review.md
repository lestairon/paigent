# Task 1 review: OpenCode prompt fragments

Commit range d93a6f8..951aa59 (one commit, 951aa59). Read from the review package; no hunk was cut off. Outside the diff I read the four claude-code fragments in `.claude/agents/{planner,implementer,reviewer,saboteur}.md` (risk: a dropped duty, which the brief forbids) and the plan's later tasks (amend).

## Check
`check-record.mjs verify --task 1 --tip 951aa59` exited 0: reuse true, record task-1-check-1.json, node pass 1888 fail 0 (core 383 + tools 1505). The log's last 15 lines end `pass 1505 / fail 0 / EXIT=0`, matching the report (core 383, tools 1505).

## Spec
- Four fragments exist at the brief's paths, each starting `**Working in scripts.**` with no marker lines (`.claude/adapters/opencode/fragments/*.md:1`).
- Duty-by-duty against the claude-code fragments: every Batch reads, Fail loudly, Big output and No idle sentence has a plain-tool equivalent; REPL-only mechanics (`.nothrow()`, `.timeout(200000)`, `Poll`, `(dispatched #N)`, `preview`) are replaced by the shell tool's timeout and re-reading the EXIT file, as the brief asks. Closing sentences kept: implementer.md:5, reviewer.md:5, saboteur.md:5; saboteur keeps "one mutant per tool call" (saboteur.md:5); reviewer keeps verify-first (reviewer.md:2) and the scratchpad rule (reviewer.md:4).
- Planner says "You have no shell" and names `codebase-memory-mcp_search_graph`, `codebase-memory-mcp_index_status`, `fff_grep`, `fff_multi_grep`, `fff_find_files` (planner.md:1), no `mcp__` spelling, and has no No-idle block (correct: no shell).
- `.claude/framework.json:4` include gains `"adapters/"`; shipped-generic test now scans it and passes in the full check.
- No forbidden file edited; no `harness:claude-code` marker in any fragment.

## Quality
- `opencode-fragments-text.test.mjs` asserts every item of the brief's Step 1 list plus the pipe, search, script-file rules and closing sentences; `harnessSyntaxHits` is called with `{n, text}` lines, which the implementer checked can produce hits. The test checks real text, not structure only.
- The `$?`/`$e` in the exit-marker form do not trip the `$`-tag pattern (syntax test passes).

## Findings
### critical
none
### important
none
### minor
- summary found: says the claude-code fragments carry "more than Context's shortened excerpt (reviewer's verify-first batch, closing sentences)", but the plan's Context excerpt (plan, "The claude-code fragments ... shortened") does name the reviewer's verify-first rule and the implementer's and reviewer's closing sentences; only the saboteur's second clause and the full wording were missing, and `.claude/agents/*.md` is a consumed input in Task 1's Interfaces, so reading it was the plan's intent, not a gap — check: soft

## Note
No `task-2-prep.md` exists; the report says task 2 consumes nothing task 1 produces, which the plan's Task 2 Interfaces confirm. No note to check.

pinned_values_unplanned: none

amend: none
full check: EXIT=0 (record task-1-check-1.json)
range: d93a6f8..951aa59
verdict: approved
fault: —
why: four fragments carry every claude-code duty in plain tool use, manifest ships adapters/, verified check record EXIT=0

## Summary
did: four OpenCode fragments make each role act by plain tool calls (parallel calls in one message, no scripts), keep every claude-code duty, and the manifest now ships .claude/adapters/
found: Context excerpts the claude-code fragments only in shortened form; the full fragments were read from .claude/agents/*.md (a Task 1 input) to carry every sentence word for word
differs: none
open: none
safe: no guarded scope; no pinned values changed; framework.json include gains "adapters/"
