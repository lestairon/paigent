# Branch review: F44 Rewrite the README

Range 0073df7..b454ca5 (2 commits: cdc2e77 backlog(F45), b454ca5 docs(F44)). Files: .claude/backlog.md, .claude/backlog/items/F45-configuration-gate-requires-optional-guarded.md, .claude/tools/tests/graph-optional-text.test.mjs, README.md. No shipped file, framework.json, CLAUDE.md, quickstart, harness contract, opencode-trial or toy file changed.

## Against the item's Scope, read as a user
- One composed document: section order Thesis, Principles, Try it, Harnesses, Known limits, Licence; Try it is one paragraph naming both harnesses; one install block covers both harnesses; the support line "Supported harnesses: Claude Code, OpenCode." no longer contradicts any limit ("Tied to Claude Code" is gone, and the test now rejects it).
- Same shape in the source: both adapter lists use the seven labels Agents, Write and tool scope, /step, Session digest and read log, Prompt fragments, Measures, MCP servers, in that order. In the rendered page they do not (finding below).
- Known limits are exactly the Scope's five (needs Claude Code or OpenCode; Node 22.18 or later; MCP server optional; no measured benefit; OpenCode live run pending), each stated for a user.
- Internal state removed: no "Local only", "no remote", pinned release, gate gap, auto-load caveat, "not machine-checked" (checked by regex on README.md: no match). Principle 5 stays. The gate gap is now F45, which cites F25-D1 and F39-D2 and is in the regenerated index; backlog-check --check is clean.
- Facts: the OpenCode lines restate the old README and the quickstart. "nothing to wire" for the plugin is supported by quickstart section 2b, which has no wiring step after sync (generate, optionally configure MCP, open OpenCode). The Node limit holds (.ts scripts under .claude/tools/sdd/).
- Test edit: only the named assertion in graph-optional-text.test.mjs (lines 79-80); readme.test.mjs and harness-contract-text.test.mjs unedited.

## Task summaries judged
- T1 found (backlog-check prints only pre-existing deferred-stale warnings): resolved, informational; the full check run here exits 0 (backlog-check first in the chain).
- T1 open: none.
- T2 found (harness-contract test checks 'not recorded' and 'REPL' within ## Harnesses): resolved, informational and true; README.md Measures (OpenCode) and Prompt fragments (Claude Code) lines meet it, the test passes.
- T2 found (Prerequisites bullet renders as the OpenCode list's eighth item): a finding, important, below.
- T2 open: none.

## Findings
critical: none
important:
- README.md:60-62: the `- **Prerequisites for \`/step\`**` bullet follows the OpenCode adapter list after only a blank line, so CommonMark renders it as an eighth item of that loose list: rendered, OpenCode shows eight items and Claude Code seven, and the prerequisites for both harnesses read as an OpenCode adapter point. This breaks Review Focus 1 (the same sub-points in the same order) and the Scope's "one composed document" in the view a user actually reads. Fix in a wave: a one-line lead-in paragraph before the bullet (for example "Both adapters need:"); the line still starts `- **Prerequisites for \`/step\`**` (graph-optional-text uses startsWith) and stays inside ## Harnesses, so no test changes. — check: soft
minor: none

pinned_values_unplanned: none (the one pinned assertion changed is the one Task 2 names)

full check: EXIT=0
Run here from the worktree root (the plan's chain): backlog-check --check, validate-plan, core 383 pass 0 fail, tools 1542 pass 0 fail.
amend: none

range: 0073df7..b454ca5
verdict: changes_requested
fault: unit
why: check EXIT=0 and scope met in source, but the Prerequisites bullet renders as an eighth OpenCode item, breaking the same-shape focus; a lead-in line was open to the implementer

## Summary
did: opened F45 for the configuration-gate gap (citing F25-D1 and F39-D2, index regenerated) and rewrote README.md as one document: both adapters under the same seven labels, one install block for both harnesses with the paths.json sentence, exactly the five user-facing limits, internal state removed; graph-optional-text.test.mjs pins the OpenCode-pending limit and rejects "Tied to Claude Code"
found: the Prerequisites bullet, separated from the OpenCode list only by a blank line, renders as that list's eighth item; the harness-contract test checks 'not recorded' and 'REPL' within ## Harnesses only
differs: a shared sentence on what /step does opens the two adapter lists; the install block sits inside Harnesses (allowed by the plan)
open: README.md:60-62 needs a lead-in line before the Prerequisites bullet so the two adapter lists render in the same shape
safe: pinned assertion in graph-optional-text.test.mjs changed as the plan names; no other pinned value touched
