# Branch review: F42 harness adapter contract

Range: 1053699..3c8bb88 (4 commits: 6ddefde plan/ledger, f7caf63 Task 1, ab9d94e Task 2, 3c8bb88 Task 3). Whole-branch review; no subagent spawned; the worktree was not changed.

## The check

Ran the plan's full check myself from the worktree root (backlog-check --check && validate-plan && core tests && tools tests), output in /tmp/claude-1000/s/900984580536/scratchpad/f42-branch-check.log. Last suite: tests 1498, pass 1498, fail 0; last line EXIT=0.

## Scope (done-when) against the range

- docs/harness-contract.md lists what a harness must provide: spawn with model tier (C1), tool limits (C3), per-agent write limits (C2), session digest (C4), read log (C5), code search (C6), shell (C7), prompt style (C8 Prompt dialect). Built.
- The REPL / tools.<name> / $ / Poll paragraph in each of the four agents (planner.md:37-44, reviewer.md:35-43, implementer.md:22-30, saboteur.md:20-28) sits between `<!-- harness:claude-code begin/end -->` markers. Built.
- A test checks the shared prompt text names no harness tool syntax: .claude/tools/tests/harness-neutral-text.test.mjs over every agent and every step template, using HARNESS_SYNTAX from .claude/tools/lib/harness-fragment.mjs. Built.
- README "What is specific to Claude Code" is now "## Harnesses" and its "Measures read Claude Code transcripts" bullet names close-measures.mjs and step-measures.mjs. Built.

## Cross-task consistency

- Fence markers: the lib's fragmentMarkers('claude-code'), the four agent files, docs/harness-contract.md:78/:82 and harness-contract-text.test.mjs (which reads the markers from the lib) all use the same two lines.
- C-numbers: doc headings C1 Spawn .. C8 Prompt dialect; README lists "C1–C8: spawn, write scope, tool scope, session digest, read log, code search, shell, prompt dialect" in the same order; harness-contract-text.test.mjs pins the same eight headings in order. The conformance checklist has one item per C plus the neutrality test.
- The doc's anchors (**Working in scripts.**, **No idle past the cache.**) match what harness-neutral-text.test.mjs asserts for the fragments.
- F43 (named as the next adapter) exists in the backlog. The new lib ships under tools/ (manifest includes tools/), and shipped-generic passes.

## Reviewed summaries

- Task 1 found: (trailing newline, end without begin, mismatched end) — resolved: lib behaviour chosen where the brief is open, tested in harness-fragment.test.mjs (task-1-review.md). open: none.
- Task 2 found: (reviewer names **The check.** inside Batch reads) — resolved: the test anchors on '\n**The check.**' (harness-neutral-text.test.mjs). open: none.
- Task 3 found: measures exit 2, not 1, when the transcript directory is absent — not resolved on the branch; deferred by task-3-review.md to when F43 touches the doc, no backlog record carries it; carried below as minor. open: none.

## Findings

critical: none
important: none
minor:
- docs/harness-contract.md:109 says the measures on another harness "find no transcript and exit 1: not recorded"; step-measures.mjs and close-measures.mjs exit 2 when the transcript directory is absent (the usual case on another harness) and exit 1 only when it exists and nothing matches. Inherited from the plan's brief; deferred by task-3-review.md to F43's doc pass but recorded in no backlog item. — check: soft
- .claude/tools/tests/harness-fragment.test.mjs:77-85 positive-sample assertions check only that the named pattern is among the hits, so a sample that also hits an unintended pattern still passes (task-1-review.md). — check: soft

pinned_values_unplanned: none (graph-optional-text.test.mjs re-pins and readme.test.mjs HEADINGS 'Harnesses' are both named by the plan, Task 2 Step 5 and Task 3 Step 5)

full check: EXIT=0
amend: none
range: 1053699..3c8bb88
verdict: approved
fault: —
why: every done-when clause is built and tested, markers and C1-C8 agree across lib, agents, doc, README and tests, full check EXIT=0; two soft minors carried

## Summary
did: added .claude/tools/lib/harness-fragment.mjs (fragment markers, prompt split, HARNESS_SYNTAX), fenced each agent's Working in scripts block as a claude-code fragment with harness-neutral shared text checked by harness-neutral-text.test.mjs, wrote docs/harness-contract.md (C1-C8, prompt fragments, adapter-owned parts, measures, conformance checklist) and renamed the README section to Harnesses naming the transcript measures
found: reviewer.md names **The check.** inside its fragment, so tests anchor on the paragraph start; the measures exit 2, not 1, when the transcript directory is absent (doc line 109 follows the brief)
differs: C7's no-project-dir fallbacks and the C1/C3/C6 Needs text are split one fact per bullet rather than prose
open: docs/harness-contract.md:109 exit-code wording to correct when F43 edits the doc; harness-fragment.test.mjs:77-85 positive samples are loose
safe: graph-optional-text.test.mjs expectations re-pinned and readme.test.mjs HEADINGS 'Harnesses' (both planned); no guarded scope
