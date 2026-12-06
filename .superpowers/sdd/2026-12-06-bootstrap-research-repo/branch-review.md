# Branch review: F22 (51883c7..HEAD; research c223103, 98d4454)

Checked directly:
- All 30 items compared against tracks C and E of docs/research-plan.md: titles (shown in the rendered index), parents, orders and depends all match. R13 depends on R19, R20, R21, R25, R27 and R29 (E4, E5, E6, E10, E12, E14). R9 depends on R3 and R24. The cross-repo depends are agent-pipeline:F14 (R6), F9 (R10) and F25 (R12, together with R3). R14 is a top-level criterion at order 21 that depends on R2, and R1 lists tests [R14]. R15 has order 10 and R1 has order 20. Every item has spec docs/research-plan.md.
- research-plan-keys.md has the same rows as the plan's map.
- Rulings: repo:id was used, the queue order is E=10 and C=20, there is no .claude/settings.json, `git remote` is empty, and git status is clean.
- Done when for F22 (M6): init ran (task 1 review: the lock's commit is main's), both tracks were imported, and --check is clean.
- Reviewed summaries: task 1 found the empty index needs a header table. That is resolved in c223103 because write mode ran once. Task 2 found that single-quoted titles keep their quote characters. That is resolved in 98d4454 because the titles are double-quoted inner text. Neither summary has an open item.

Checks run:
- research: `node .claude/tools/backlog-check.mjs --check` exited 0 and printed "backlog: 30 items, no contradictions".
- worktree: `backlog-check --check && validate-plan` exited 0 and printed "backlog: 33 items, no contradictions".

Findings:
- critical: none
- important: none
- minor: none

pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: 51883c7..10e78ad
verdict: approved
fault: —
why: the 30 items match tracks C and E row for row, the plan's rulings were followed, and --check exits 0 in both repos

## Summary
did: created the local git repo /home/lestairon/projects/research, installed the framework by install.mjs init from agent-pipeline main (lock source the main checkout, commit 51883c7), and imported tracks C and E as R1 to R30 with the key-to-id map in docs/research-plan-keys.md (research commits c223103, 98d4454); --check there exits 0 with 30 items
found: an empty index still renders a header table, so write mode had to run once in Task 1; single-quoted YAML titles keep their quote characters, so post titles are stored as double-quoted inner text
differs: the cross-repo depends are written repo:id (agent-pipeline:F9, F14, F25), not repo:key, and queue order is E=10, C=20 (both plan rulings); the post titles drop the spec's outer quote marks
open: none
safe: no --force, no remote, no push, no settings.json, no research: id in agent-pipeline; no pinned values touched
