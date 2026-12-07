# Task 1 report — /step, planner and reviewer go on without the graph

Commit: d89a9b0 (feat(F41): /step warns and goes on without the graph; agents fall back to text search)

- Step 1-2: created .claude/tools/tests/graph-optional-text.test.mjs verbatim from the brief; before the edits 7/7 tests failed.
- Steps 3-6: applied the brief's replacement texts verbatim to SKILL.md (section 0, 2.6, section 7), planner.md (Graph first, Forward what you read), reviewer.md, implementer.md, saboteur.md.
- Step 7: focused test 7/7 pass. Full check (task-1-check-1.log): EXIT=0; core 383/383, tools 1470/1470. Check record task-1-check-1.json written.
- Review-focus git grep (`not indexed, stop`, `stops when the project`, `stops if it is not indexed`, `queried the codebase-memory`) over .claude/agents .claude/skills: no hits.

## Summary
did: /step section 0 now warns, recommends index_repository and goes on when index_status reports not indexed or fails, telling every planner and reviewer spawn `graph: absent`; 2.6 writes the graph row in the ledger-init batch; section 7 re-indexes only with the graph present; planner and reviewer fall back to text search; implementer and saboteur no longer claim the planner always queried the graph
found: every edit anchor matched the plan's Context exactly; the review-focus git grep over .claude/agents and .claude/skills lists nothing
differs: none
open: none
safe: no guarded-scope file; no pinned values changed; allowed-tools unchanged; bold anchors and section headings kept
