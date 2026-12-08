# Task 4 report: Generator for the OpenCode adapter files

Commit ea07387 (base 0241e15), made by the previous implementer of this task, who hit the usage limit after the commit and check 1. This round read ea07387 against the brief, changed nothing, and wrote this report.

## Read against the brief
- `.claude/tools/lib/opencode-adapter.mjs`: exports ROLES, TIERS, DEFAULT_MODELS, SOURCES, agentFrontmatter and openCodeFiles with the brief's values. It is pure (it imports only harness-fragment.mjs and has no fs). The header comment names matrix rows 2-4 as the source of the frontmatter shape and says it is unverified until docs/opencode-trial.md. The YAML is written by hand and each resource goes through JSON.stringify, so it is double-quoted. The new block is the opencode begin marker, a blank line, the fragment with trailing newlines trimmed, a blank line, then the end marker, and it replaces lines from..to of the one claude-code fragment. A missing source, splitPrompt errors, or a claude-code fragment count other than 1 gives an error naming the path, and that role's files are not emitted.
- `.claude/tools/tests/opencode-adapter.test.mjs`: 10 tests. They cover brief cases 1-8 and add a frontmatter-order case and an agent with no fragment. Case 2 puts the source frontmatter and claude-code block back and compares the result to the whole source.
- `.claude/tools/tests/harness-fragment.test.mjs`: the positive samples now use deepEqual against [name]. Only `tools['mcp__x']` hit two patterns (tools-call and mcp-name), so only that sample changed, to `tools['x']`.
- No type casts and no extra files.

## Tests
- Focused: `node --test .claude/tools/tests/opencode-adapter.test.mjs .claude/tools/tests/harness-fragment.test.mjs`: 24 tests, 24 pass, 0 fail, exit 0 (re-run this round).
- Full check: task-4-check-1.log ends EXIT=0 (node 1913 pass, 0 fail). `check-record.mjs verify --task 4 --tip ea07387` returned reuse true for task-4-check-1.json. The tree key is still 66bc81d7…, so no check 2 was needed.
- Red step: the previous implementer's session ended with no report, so this round has no log showing the new test failing first. Before the lib existed, the adapter test would have failed on the missing import. For F42-D2, running `harnessSyntaxHits` on the old sample `` `tools['mcp__x']` `` this round gave ["tools-call","mcp-name"]. With the old sample, the tightened deepEqual fails.
- Each of the four source descriptions sits on its one `description:` line (no block scalar), so copying that single line is complete.

## Summary
did: openCodeFiles builds the 8 OpenCode agents (role x tier) from each source agent with its frontmatter replaced (source description, mode subagent, tier model, ordered permissions: planner edits only plans+ledger and no bash, reviewer only ledger, implementer edits all, saboteur none, none spawn subagents) and its claude-code fragment swapped for the opencode one, plus the command and plugin copied unchanged; F42-D2 positive samples now assert exactly one hit name
found: the tools['mcp__x'] sample also hit mcp-name, so it became tools['x']; the previous implementer committed ea07387 and ran check 1 but left no report, and that commit met the brief, so this round changed no code
differs: agentFrontmatter takes a description field in its options object beside paths and models (the brief says openCodeFiles copies the description in, and this is how it gets passed)
open: none
safe: no guarded scope; no pinned values changed
