# Task 2 report: Compose the README

Commit: b454ca5 (README.md, .claude/tools/tests/graph-optional-text.test.mjs)

- Step 1: replaced the one assertion; graph-optional-text ran red (8 pass, 1 fail) on the old README.
- Step 2: rewrote README.md from ## Try it on; title, opening lines, Thesis and the seven Principles unchanged. Removed Local only, the pinned-release limit, the gate gap, the auto-load caveat, Tied to Claude Code and the not-machine-checked limit.
- Step 3: the five README tests pass (30 pass, 0 fail); the step's grep prints nothing (exit 1).
- Step 4: full check EXIT=0 (task-2-check-1.log; core 383 pass, tools 1542 pass); record task-2-check-1.json written.
- Diff read against the brief: only the two named files changed; the install commands are byte-identical to before; relative links are docs/quickstart.md (and its #2b anchor), examples/toy/, docs/harness-contract.md, docs/opencode-trial.md.

## Summary
did: README.md is one composed document: Try it as one paragraph naming both harnesses, Harnesses with the three layers, the support line and both adapters under the same seven labels in the same order, one Prerequisites bullet, one install block for both harnesses with the paths.json sentence, exactly five user-facing Known limits; graph-optional-text.test.mjs pins the OpenCode-pending limit and rejects "Tied to Claude Code"
found: the harness-contract test checks 'not recorded' and 'REPL' across the whole README, met by the OpenCode Measures line and the Claude Code fragment line
differs: Harnesses opens the two lists with one shared sentence on what /step does (moved from the old Claude Code skill bullet) so each /step entry stays short; the install block sits inside Harnesses
open: none
safe: pinned assertion in graph-optional-text.test.mjs changed from '**Tied to Claude Code.**' present to absent plus '**OpenCode live run pending.**' present


# Branch fix wave 1 report

Commit: 203977d (README.md only)

- Finding (branch review, important): README.md:60-62, the Prerequisites bullet rendered as the OpenCode list's eighth item. Added the paragraph "Both adapters need:" between the OpenCode list and the bullet, so the bullet starts its own list; it still starts `- **Prerequisites for `/step`**` and stays inside ## Harnesses.
- Focused tests (readme, graph-optional-text, harness-contract-text): 22 pass, 0 fail.
- Full check: EXIT=0 (task-2-check-2.log; core 383 pass, tools 1542 pass); record task-2-check-2.json written.
- No test edited.

## Summary
did: README.md is one composed document: Try it as one paragraph naming both harnesses, Harnesses with the support line and both adapters under the same seven labels in the same order (seven rendered items each), a "Both adapters need:" lead-in and one shared Prerequisites bullet, one install block for both harnesses with the paths.json sentence, exactly five user-facing Known limits; graph-optional-text.test.mjs pins the OpenCode-pending limit and rejects "Tied to Claude Code"
found: a list bullet after another list with only a blank line joins it as a loose-list item; a paragraph between them is needed to start a new list
differs: Harnesses opens the two lists with one shared sentence on what /step does, and a one-line lead-in introduces the shared Prerequisites bullet; the install block sits inside Harnesses
open: none
safe: pinned assertion in graph-optional-text.test.mjs changed from '**Tied to Claude Code.**' present to absent plus '**OpenCode live run pending.**' present; no other pinned value touched
