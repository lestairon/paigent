# Task 1 report: OpenCode prompt fragments

Commit: 951aa59 feat(F43): OpenCode prompt fragments for the four roles; manifest ships .claude/adapters/

## What was done
- Step 1: wrote `.claude/tools/tests/opencode-fragments-text.test.mjs` (7 tests); it failed 7/7 with the files missing.
- Step 2: wrote `.claude/adapters/opencode/fragments/{planner,implementer,reviewer,saboteur}.md`. Each starts `**Working in scripts.**`, has no harness marker and no `harnessSyntaxHits`. Each keeps its claude-code fragment's Batch reads, Fail loudly and Big output rules in plain tool use; implementer, reviewer and saboteur keep No idle past the cache with the `{ <cmd>; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e` form and their own closing sentence; the saboteur keeps one mutant per tool call; the planner says it has no shell and names `codebase-memory-mcp_search_graph`, `codebase-memory-mcp_index_status`, `fff_grep`, `fff_find_files`, `fff_multi_grep`. Added `"adapters/"` to `.claude/framework.json` include. Focused test 7/7 pass; shipped-generic.test.mjs 2/2 pass.
- Step 3: full check, log task-1-check-1.log: EXIT=0 (core 383 pass, tools 1505 pass). Record task-1-check-1.json written.
- Step 4: one commit, 951aa59.

The test also asserts, beyond the brief's list, the search, pipe and script-file rules, the closing sentences, `check-record.mjs verify` in the reviewer's, and that the planner's has no No-idle block.

Status: DONE_WITH_CONCERNS. Concern: `### Context` excerpted the claude-code fragments only in shortened form, while the brief requires each OpenCode fragment to drop nothing; the full fragments were read from `.claude/agents/*.md` (a planner excerpt defect, no effect on the work).

Verified `harnessSyntaxHits` takes `{n, text}` lines: a sample line with `Poll` and `mcp__` returns two hits, so the syntax test can fail.

No note for task 2: it shares no file with task 1 and consumes nothing it produces.

## Summary
did: four OpenCode fragments make each role act by plain tool calls (parallel calls in one message, no scripts), keep every claude-code duty, and the manifest now ships .claude/adapters/
found: the claude-code fragments carry more than Context's shortened excerpt (reviewer's verify-first batch, closing sentences); fragments were read from .claude/agents/*.md to carry them all
differs: none
open: none
safe: no guarded scope; no pinned values changed; framework.json include gains "adapters/"
