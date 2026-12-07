# Task 2 report: Agents' Working-in-scripts blocks become Claude Code fragments

Commit: ab9d94e (range f7caf63..ab9d94e)

## Steps
1. Wrote .claude/tools/tests/harness-neutral-text.test.mjs: roles present; one claude-code fragment per agent, no split errors, fragment starts with **Working in scripts.** and includes "REPL tool", markers on their own lines with a blank line before begin and after end; harnessSyntaxHits(sharedLines) is [] for every agent and every step template (failure message lists file:line pattern: text); no shared line starts with **Working in scripts.**; anchors (No idle past the cache in implementer/reviewer/saboteur fragments, implementer "in the braced form of", reviewer 'under "Working in scripts"'); the new Graph first / The check wording, and the old `value of \`$\`` gone.
2. Ran it red: exit 1, hits on the unfenced blocks and on planner 33, reviewer 31 and 43.
3. Fenced the blocks at planner 37-40, reviewer 35-39, implementer 22-26, saboteur 20-24 (located by the **Working in scripts.** line and the next blank line; matched the brief's line numbers). No character inside the blocks changed.
4. Three wording edits: planner Graph first, reviewer Graph first, reviewer The check, exactly as the brief gives.
5. Re-pinned graph-optional-text.test.mjs as the brief gives (line 50 'Grep','Glob'; line 53 `multi_grep`; added the no 'tools.' line for planner and reviewer).
6. Focused tests pass (exit 0). The first green run failed once on the reviewer The check assertion: `between(reviewer, '**The check.**', ...)` found the earlier mention inside the Batch reads bullet; the test now anchors on '\n**The check.**'.
   Full check: task-2-check-1.log, EXIT=0; core 383/383, tools 1493/1493; record task-2-check-1.json written.
7. Committed the six files named.

## Tests
- node --test .claude/tools/tests/harness-neutral-text.test.mjs .claude/tools/tests/graph-optional-text.test.mjs: exit 0
- full check: EXIT=0 (core 383 pass 0 fail, tools 1493 pass 0 fail)

## pinned_values_changed
- graph-optional-text.test.mjs: 'tools.Grep', 'tools.Glob' -> 'Grep', 'Glob'; 'tools.mcp__fff__grep' -> '`multi_grep`' (as the plan names)

## Summary
did: fenced each agent's **Working in scripts.** block (planner, reviewer, implementer, saboteur) between <!-- harness:claude-code begin/end --> markers with blank lines around, made three shared-text wordings harness-neutral, re-pinned F41's Graph first test, and added harness-neutral-text.test.mjs (7 tests)
found: reviewer.md names **The check.** first inside its Batch reads bullet, so the test locates the paragraph by '\n**The check.**'
differs: none
open: none
safe: graph-optional-text.test.mjs expectations 'tools.Grep','tools.Glob' -> 'Grep','Glob' and 'tools.mcp__fff__grep' -> '`multi_grep`'; no guarded scope
