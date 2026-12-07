# Branch review — F41 graph-optional step

Plan: docs/superpowers/plans/2026-12-07-graph-optional-step.md
Range: b1cb162..64a99cc (d89a9b0 Task 1, 64a99cc Task 2). 8 files, +115 -17.

## What was checked
- Full check run by the reviewer from the worktree root (backlog-check, validate-plan, core tests, tools tests): EXIT=0, tools suite pass 1472 fail 0; log /tmp/claude-1000/s/410496936734/scratchpad/f41-branch-check.log.
- Done-when of the item, against the branch:
  - /step warns, recommends indexing, proceeds: SKILL.md section 0 (present/absent, failed index_status call counts as absent, one-line warning naming index_repository, "Never index the project yourself"). Review Focus 1 holds.
  - Planner and reviewer fall back to text search: their **Graph first.** paragraphs carry the three absence signals and the text-search tools; planner writes `graph: absent` first in `### Context`; **Forward what you read.** now says "against the code". Implementer and saboteur no longer claim the planner always queried the graph.
  - Ledger records graph state: SKILL.md 2.6 puts `ledger <dir> init` and the `preflight --scope step --what "codebase-memory index"` row in one `batch`. Rebuild keeps it: .claude/core/lib/ledger-rebuild.mjs:1-2 rewrites only the Task lines and the Attempts table and keeps every other line; ORDER in backlog-write-ledger.mjs keeps `Pre-flight scan`. Review Focus 2 holds.
  - README and quickstart: recommended, not required (README prerequisites and known limit; quickstart prerequisite, step 2, troubleshooting). The quickstart's sh fence is untouched (not in the diff).
- Review Focus 3: section 7 re-indexes only "With the graph present"; with `graph: absent` nothing to re-index.
- Review Focus 4: `git grep -n -e 'not indexed, stop' -e 'stops when the project' -e 'stops if it is not indexed' -e 'queried the codebase-memory' 64a99cc -- .claude/agents .claude/skills README.md docs/quickstart.md` lists nothing (exit 1).
- Review Focus 5: each test that looks for new wording also asserts the old wording is gone, except the spawn sentence, 2.6 and section 7 tests, which test new sentences with no old counterpart (section 7's "With the graph present" fails on the old text; 2.6's batch strings are absent from the old text).
- Global Constraints: bold anchors and the four headings kept (step-read-ahead-text tests pass); allowed-tools not in the diff; no file under .claude/core/ or .claude/tools/ changed except the new test; no backlog item edited; shipped-generic passes.
- No `### Rule trace` in the plan, so findings carry the check tag alone.
- validate-plan accepts a plan whose `### Context` opens with `graph: absent` (the planner's new instruction): a copy with that line exits 0, as does the original.
- preflight (outside the full check): `preflight.mjs --quiet --exit-zero` prints the same seven lines in the worktree as on main; the branch adds no missing-path finding.
- No other shipped text says `/step` stops without an index: a text search for codebase-memory, index_status, not indexed and index_repository in docs/ (outside studies and plans), examples/toy/, .claude/rules/, CLAUDE.md and .claude/tools/ finds only the updated quickstart lines and the hook matcher and read-log constants that name the snippet tool.
- This step's own progress.md has no graph row: expected, the run uses main's pinned SKILL.md, not the branch's.

## Reviewed summaries
- Task 1 found: "every edit anchor matched the plan's Context exactly; the review-focus git grep over .claude/agents and .claude/skills lists nothing" — resolved: no gap; confirmed by the git grep above at 64a99cc.
- Task 1 open: none.
- Task 2 found: "the README line cited as 62 was 63 in the file; edited by text" — resolved in 64a99cc (the edit landed on the right line); a one-line drift in the plan's Context, no effect.
- Task 2 open: none.

## Findings
critical: none
important: none
minor: none

pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: b1cb162..64a99cc
verdict: approved
fault: —
why: every done-when point and Review Focus check holds on the branch, the stop-wording grep is empty, and the full check ran by the reviewer ends EXIT=0

## Summary
did: /step section 0 now treats a missing index or a failed index_status call as graph absent, warns, recommends index_repository and goes on, telling planner and reviewer spawns `graph: absent`; 2.6 writes the graph row (`graph: absent` or `graph: indexed`) in the ledger-init batch; section 7 re-indexes only with the graph present; planner and reviewer fall back to text search, implementer and saboteur no longer say the planner always queried the graph; README and quickstart list codebase-memory as recommended, not required; graph-optional-text.test.mjs pins the wording and the row form
found: the plan's README line 62 was line 63; the edit was made by text
differs: none
open: none
safe: no guarded-scope file; no pinned values changed; allowed-tools unchanged; quickstart sh fence unchanged; no core or tools code changed beyond the new test
