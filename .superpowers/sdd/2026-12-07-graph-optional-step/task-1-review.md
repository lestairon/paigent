# Task 1 review — /step, planner and reviewer go on without the graph

Commit range: b1cb162..d89a9b0 (one commit, d89a9b0).

## What was checked
- The diff against Task 1 steps 1-6: each replacement text in SKILL.md (section 0 lines 16-24, 2.6 lines 196-199, section 7 lines 689-691), planner.md (`**Graph first.**`, `**Forward what you read.**`), reviewer.md, implementer.md and saboteur.md matches the plan word for word; the new test file .claude/tools/tests/graph-optional-text.test.mjs is the plan's Step 1 text verbatim.
- Review Focus 1: section 0 no longer stops; a failed `index_status` call is treated as absent (SKILL.md:21).
- Review Focus 2: the graph row is in the same `batch` as `ledger <dir> init` (SKILL.md:197-198). Rebuild keeps it: .claude/core/lib/ledger-rebuild.mjs:1-2 rewrites only the Task lines and the Attempts table, "Every other line stays as it is"; ORDER in .claude/core/lib/backlog-write-ledger.mjs:13 keeps `Pre-flight scan`.
- Review Focus 3: section 7 re-indexes only "With the graph present" (SKILL.md:689-691).
- Review Focus 4: the git grep at d89a9b0 lists nothing under .claude/agents and .claude/skills; its three hits are README.md:48, docs/quickstart.md:14 and :57, which are Task 2's files (plan Task 2 steps 3-4), so not a Task 1 gap.
- Review Focus 5: every new-wording assertion is paired with an old-wording-gone assertion (section 0, Graph first in planner/reviewer, Forward what you read, implementer/saboteur); 2.6 and section 7 are new text with no old sentence to remove beyond the replaced one, and section 7's `With the graph present` fails on the old text.
- Global Constraints: bold anchors and the four headings kept; allowed-tools (SKILL.md:5) not in the diff; no file under .claude/core/ or .claude/tools/ changed except the new test; no item record edited; no backticked missing repo path added.
- Focused test: `node --test .claude/tools/tests/graph-optional-text.test.mjs` pass 7, fail 0.
- Note task-2-prep.md: the test file is 68 lines plus the final newline, helpers at lines 8-16 as stated, last test closing at line 68; SKILL.md:16-24 is the section 0 wording. Accurate enough to send Task 2 to the right place.
- Summary lines checked against the diff: all five accurate.

## Findings
critical: none
important: none
minor: none

pinned_values_unplanned: none

full check: EXIT=0 (record task-1-check-1.json)
(check-record verify exit 0, reuse true; node pass 1853 fail 0; log tail ends `ℹ pass 1470 ℹ fail 0 ... EXIT=0`, matching the report's core 383 + tools 1470.)
amend: none
range: b1cb162..d89a9b0
verdict: approved
fault: —
why: every Task 1 edit matches the plan verbatim, Review Focus points hold, and the reused full check record verifies with EXIT=0

## Summary
did: /step section 0 now warns, recommends index_repository and goes on when index_status reports not indexed or fails, telling every planner and reviewer spawn `graph: absent`; 2.6 writes the graph row in the ledger-init batch; section 7 re-indexes only with the graph present; planner and reviewer fall back to text search; implementer and saboteur no longer claim the planner always queried the graph
found: every edit anchor matched the plan's Context exactly; the review-focus git grep over .claude/agents and .claude/skills lists nothing
differs: none
open: none
safe: no guarded-scope file; no pinned values changed; allowed-tools unchanged; bold anchors and section headings kept
