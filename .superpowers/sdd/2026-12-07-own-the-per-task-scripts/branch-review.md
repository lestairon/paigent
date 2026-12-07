# Branch review: F39 own the per-task scripts

Range 2bbe172..HEAD, 9 commits, 20 files.

## Reviewed summaries
- T1 found (preflight fails on main): deferred, plan rev 2 Global Constraints names it a separate defect reported to the owner.
- T2 found (planTasks 1-based slice): resolved in task-brief.ts; exact-cut tests pass.
- T5 found (no "## 5." heading): resolved in step-own-scripts-text.test.mjs.
- T6 found (two more README mentions): resolved in dcc4a9e.
- All open: none.

## Checks
- Full check run by me: 1432 pass, 0 fail.
- No `as`, `any` or non-null `!` in the four .ts files.
- No plugins/cache, superpowers:, REQUIRED SUB-SKILL, or "superpowers plugin" in .claude/skills, .claude/agents, README.md, docs/quickstart.md.
- Fresh git repo (init, two commits, run outside this repo): workspace.ts, task-brief.ts and review-package.ts all succeed; .gitignore is `*`, plan-path is repo-relative.
- Node claim: type stripping is on by default (unflagged) from v22.18.0; README and quickstart say 22.18 or later. True. Local node v24.14.0.
- pinned_values_unplanned: none.

## Findings
- minor: Step 2 red runs skipped in Tasks 1, 2, 3, 5; tests assert exact results, so this is process only — check: soft

full check: EXIT=0
amend: none
range: 2bbe172..dcc4a9e
verdict: approved
fault: —
why: full check EXIT=0, no casts, plugin references gone, scripts work in a fresh repo
## Summary
did: F39 built: own TypeScript sdd scripts (repo.ts, workspace.ts, task-brief.ts, review-package.ts) under .claude/tools/sdd/ with 21 node:test cases, three own spawn templates under .claude/skills/step/templates/, /step and planner pointed at them with no plugin-cache entries or REQUIRED SUB-SKILL line, README and quickstart drop the plugin and state Node 22.18+.
found: preflight.mjs --quiet fails on main itself (plan rev 2 dropped it from the full check; separate defect reported to the owner); SKILL.md has no "## 5." heading so the test bounds section 4 by the next "## "; README named the plugin in two further places, also edited.
differs: Step 2 red runs skipped in Tasks 1, 2, 3, 5 (process only).
open: preflight failing on main (outside this item, reported to the owner)
safe: none
