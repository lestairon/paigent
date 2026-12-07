# Task 3 report: harness contract doc and README Harnesses section

Commit: 3c8bb88 (on ab9d94e).

## Steps
1. Wrote .claude/tools/tests/harness-contract-text.test.mjs: doc exists; C1-C8 `### ` headings in order, each section (to the next `##`/`###`) with `- **Needs:**`, `- **Required:** yes|optional`, `- **Claude Code:**`; the five `## ` headings and >= 8 `- [ ] ` checklist lines; the marker lines from fragmentMarkers('claude-code') and the listed strings; README has `## Harnesses`, not the old heading, and its section carries the listed strings and the Prerequisites bullet. Section reading skips ``` and ~~~ fences.
2. Ran it before the doc: 0 pass, 5 fail.
3. Wrote docs/harness-contract.md per the brief, one fact per bullet. The Prompt fragments section shows the two markers in a ~~~text block with blank lines around each.
4. Replaced README lines 35-42 with `## Harnesses`, the three-layer list (core sentence unchanged), "Supported harnesses: Claude Code. An OpenCode adapter is planned.", "The Claude Code adapter contains:", and added the Prompt fragments and Measures bullets before the unchanged Prerequisites bullet. Known limits unchanged.
5. readme.test.mjs HEADINGS now ['Thesis', 'Principles', 'Harnesses', 'Known limits', 'Licence'].
6. Focused tests (contract, readme, graph-optional, step-own-scripts, artifact-paths): 29 pass, 0 fail. Full check: task-3-check-1.log, EXIT=0 (core 383 pass, tools 1498 pass, 0 fail); record task-3-check-1.json written.
7. Committed the four files.

No prep note: Task 3 is the last task.

pinned_values_changed: readme.test.mjs HEADINGS third entry 'What is specific to Claude Code' -> 'Harnesses'.

## Summary
did: wrote docs/harness-contract.md (C1-C8 each with Needs, Required, Claude Code and, for C4/C5, Without it; Prompt fragments with the marker block; Adapter-owned parts naming F15; Measures; a 9-item conformance checklist), renamed the README section to Harnesses with core/contract/adapter layers, supported harnesses and two new adapter bullets, and added harness-contract-text.test.mjs (5 tests)
found: nothing the plan did not say; graph-optional-text, step-own-scripts-text and artifact-paths-text still pass against the new README
differs: C7's no-project-dir fallbacks are bullets labelled "No project-dir variable:" (one fact per bullet) rather than prose in the Claude Code line; C1, C3, C6 split their Needs/Claude Code text over several bullets
open: none
safe: readme.test.mjs HEADINGS 'What is specific to Claude Code' -> 'Harnesses' (planned, Step 5)
