# Task 2 review: Compose the README

Commit range cdc2e77..b454ca5 (one commit, b454ca5). Files: README.md, .claude/tools/tests/graph-optional-text.test.mjs, the two the task names.

## Spec
- Section order: Thesis, Principles, Try it, Harnesses, Known limits, Licence. Title, opening lines, Thesis and the seven Principles are unchanged (README.md:1-26).
- Try it is one paragraph that links the quickstart, the toy and the quickstart's OpenCode anchor, and names both harnesses (README.md:30).
- Harnesses has the three layers, then `Supported harnesses: Claude Code, OpenCode.`, then both adapters under the same seven labels in the same order: Agents, Write and tool scope, `/step`, Session digest and read log, Prompt fragments, Measures, MCP servers (README.md:42-60). There is one `- **Prerequisites for \`/step\`**` line, inside Harnesses, covering both harnesses (README.md:62).
- The install block's init and sync commands are byte-identical to before. The paragraph after them covers both harnesses, says neither command touches the backlog or `settings.json`, and has the `.claude/paths.json` sentence (README.md:64-71).
- Known limits are exactly the plan's five, each written for a user, and the OpenCode-pending limit links docs/opencode-trial.md (README.md:75-79).
- Removed: Local only, no remote, the pinned-release limit, the gate gap, the auto-load caveat, Tied to Claude Code, and the not-machine-checked limit. Principle 5 stays. The remaining `main` mention is the user-facing "merge on `main`" (README.md:40).
- Facts I checked against the repo: `.ts` scripts exist under .claude/tools/sdd/ (four files), so the Node 22.18 limit holds. The OpenCode lines restate the old README and claim nothing new.
- Test edit: only the one assertion in graph-optional-text.test.mjs, replaced by the two lines the brief gives (.claude/tools/tests/graph-optional-text.test.mjs:79-80). readme.test.mjs and harness-contract-text.test.mjs are not edited.
- No unasked additions. The shared /step sentence (README.md:40) is the old skill bullet's text moved so that it covers both adapters.

## Findings
critical: none
important: none
minor:
- README.md:60-62: a blank line separates the Prerequisites bullet from the OpenCode adapter list, but in CommonMark a blank line between two `- ` items continues the same (loose) list. Rendered, the OpenCode list therefore shows eight items, the last being Prerequisites, while the Claude Code list shows seven, which undercuts the "same shape" focus in the rendered view. A one-line lead-in before the bullet (for example "Both adapters need:") would end the list. — check: soft
- summary found: it says harness-contract-text.test.mjs checks 'not recorded' and 'REPL' "across the whole README". The test checks them only within the `## Harnesses` section (.claude/tools/tests/harness-contract-text.test.mjs:68-72), which the README meets at lines 48 and 58. — check: soft

pinned_values_unplanned: none. The one pinned assertion changed is the one the plan names.

full check: EXIT=0 (record task-2-check-1.json)
check-record verify reused the record: node 1925 pass, 0 fail (core 383 and tools 1542, matching the report). The log tail ends `EXIT=0`.
amend: none
range: cdc2e77..b454ca5
verdict: approved
fault: —
why: the README is composed to the brief, has exactly the five limits and no internal state, the only test edit is the named assertion, and the check record verified EXIT=0

## Summary
did: README.md is one composed document: Try it as one paragraph naming both harnesses, Harnesses with the three layers, the support line and both adapters under the same seven labels in the same order, one Prerequisites bullet, one install block for both harnesses with the paths.json sentence, exactly five user-facing Known limits; graph-optional-text.test.mjs pins the OpenCode-pending limit and rejects "Tied to Claude Code"
found: the harness-contract test checks 'not recorded' and 'REPL' within the ## Harnesses section, met by the OpenCode Measures line and the Claude Code fragment line; the Prerequisites bullet, separated from the OpenCode list only by a blank line, renders as that list's eighth item
differs: Harnesses opens the two lists with one shared sentence on what /step does (moved from the old Claude Code skill bullet) so each /step entry stays short; the install block sits inside Harnesses (allowed by the plan)
open: none
safe: pinned assertion in graph-optional-text.test.mjs changed from '**Tied to Claude Code.**' present to absent plus '**OpenCode live run pending.**' present (the change the plan names)

## Fix wave 1 re-review

Finding checked: branch-review.md, important, README.md Prerequisites bullet rendering as an eighth OpenCode list item.

- ADDRESSED. README.md now has the paragraph "Both adapters need:" between the OpenCode list (seven bullets, ending at the MCP servers line) and the Prerequisites bullet, with blank lines on both sides. A paragraph ends a CommonMark list, so the OpenCode list renders seven items, the Claude Code list renders seven, and the Prerequisites bullet starts its own one-item list. The bullet still begins `- **Prerequisites for `/step`**` and stays inside `## Harnesses` (the install block follows in the same section).
- Fix diff scope: 203977d changes README.md only, two insertions (the lead-in line and its blank line). No test, backlog or other file changed. No fix-introduced breakage found; the lead-in reads correctly as the introduction to the shared bullet.
- Fix report names the focused tests (readme, graph-optional-text, harness-contract-text: 22 pass) and the full check; I reran the full check myself.
- Pinned values: none changed in this fix; pinned_values_unplanned: none.
- Out-of-scope observation: the earlier minor on the summary's "across the whole README" wording was in the first task report and is superseded by the fix report's summary, which no longer makes that claim.

full check: EXIT=0
Plan full check rerun in the worktree (log /tmp/claude-1000/s/919554148666/scratchpad/f44-fw1.log): core 383 pass, 0 fail; tools 1542 pass, 0 fail; last line EXIT=0.
amend: none
range: b454ca5..203977d
verdict: approved
fault: —
why: the Both adapters need: lead-in separates the lists so each renders seven items, the Prerequisites bullet stands apart inside Harnesses, only README.md changed, and the full check ended EXIT=0

## Summary
did: README.md gains a "Both adapters need:" lead-in between the OpenCode list and the shared Prerequisites bullet, so each adapter list renders seven items and the bullet is its own list inside ## Harnesses
found: a list bullet after another list with only a blank line joins it as a loose-list item; a paragraph between them is needed to start a new list
differs: one lead-in line the plan did not name, added to fix the branch review's important finding
open: none
safe: none; no pinned value touched, README.md only
