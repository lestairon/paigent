# Task 4 review: Generator for the OpenCode adapter files

Commit range 0241e15..ea07387 (one commit, ea07387). Read from the review package; no hunk was cut off. Read outside the diff: the committed file at ea07387 for the task-5-prep line numbers, and the plan's later tasks for amend.

## Spec
- Exports ROLES, TIERS, DEFAULT_MODELS, SOURCES with the brief's values (.claude/tools/lib/opencode-adapter.mjs:15-23); agentFrontmatter (:53) and openCodeFiles (:85) are pure, importing only harness-fragment.mjs.
- Permissions per role match the brief and Review Focus C2 (:42-50): planner edit * deny, plans+ledger in plain and .worktrees/*/ form, bash * deny; reviewer ledger pair only; implementer edit * allow; saboteur edit * deny; every role subagent * deny. Each resource is JSON.stringify'd, so double-quoted (:60).
- The new block is begin, blank, fragment trimmed of trailing newlines, blank, end, replacing lines from..to of the one claude-code fragment (:78-80). Header comment names matrix rows 2-4 and calls the shape unverified (:5-11).
- Missing source, splitPrompt errors, or a claude-code count other than 1 gives an error naming the path and skips that role (:93-97, :71-73).
- Tests cover brief cases 1-8 (opencode-adapter.test.mjs): case 2 rebuilds the source whole and compares it; case 3 checks the fragment text and harnessSyntaxHits over non-frontmatter lines; case 5 uses work/... paths; case 8 drops saboteur.md. F42-D2: positive samples now deepEqual [name]; only tools['mcp__x'] changed, which did hit two patterns (harness-fragment.test.mjs:77,82).
- The description-in-options departure is needed to carry the source description, and is named in differs.

## Findings
critical: none
important: none
minor:
- openCodeFiles does not check that paths carries plans and ledger; a partial paths object yields "undefined/**" globs silently (.claude/tools/lib/opencode-adapter.mjs:33-46). Task 5 passes artifactPaths, which fills defaults, so no current caller hits it. — check: soft
- The description is copied as its first line only (:74); a YAML block-scalar description would be cut. The four sources are single-line today (report checked). — check: soft
- No test drops a fragment source (.claude/adapters/opencode/fragments/<r>.md); the code path at :94 is untested. The brief's case 8 names only the agent. — check: soft

pinned_values_unplanned: none

## Summary check
The five lines match the diff. Note task-5-prep.md: every line checked (ROLES :15, TIERS :16, DEFAULT_MODELS :17, SOURCES :18, OUT :25, agentFrontmatter :53, openCodeFiles :85, errors :93) and each matches the code. No findings.

The record log ends with the tools suite at pass 1530, fail 0, EXIT=0, and verify counts node 1913 pass, 0 fail across both suites, which matches the report.

full check: EXIT=0 (record task-4-check-1.json)
amend: none
range: 0241e15..ea07387
verdict: approved
fault: —
why: generator and tests meet every brief case and the C2 write-scope focus; the check record verifies EXIT=0 (node 1913 pass, 0 fail); only minor edge cases remain

## Summary
did: openCodeFiles builds the 8 OpenCode agents (role x tier) from each source agent with its frontmatter replaced (source description, mode subagent, tier model, ordered permissions: planner edits only plans+ledger and no bash, reviewer only ledger, implementer edits all, saboteur none, none spawn subagents) and its claude-code fragment swapped for the opencode one, plus the command and plugin copied unchanged; F42-D2 positive samples now assert exactly one hit name
found: the tools['mcp__x'] sample also hit mcp-name, so it became tools['x']; the previous implementer committed ea07387 and ran check 1 but left no report, and that commit met the brief, so this round changed no code
differs: agentFrontmatter takes a description field in its options object beside paths and models (the brief says openCodeFiles copies the description in, and this is how it gets passed)
open: none
safe: no guarded scope; no pinned values changed
