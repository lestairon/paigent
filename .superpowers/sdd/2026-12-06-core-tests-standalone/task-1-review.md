# Task 1 review

Commit e6914e6 (one commit over c6cb9e1): adds .claude/tools/tests/fixtures/fff-bash-gate/fff-bash-gate (mode 100755), repoints GATE in fff-gate-proposal.test.mjs and rewrites its header comment. No assertion changed (diff is 6 lines of comment and the GATE path).

## Checks run
- Fixture bytes: `git show framework-extraction-point:.superpowers/sdd/2026-11-26-settings-and-hooks/proposals/fff-bash-gate | cmp` against the fixture exits 0. The fixture holds no "agent-world" or ".superpowers" text.
- `node --test .claude/tools/tests/fff-gate-proposal.test.mjs`: 39 tests, 39 pass, 0 fail.
- Full check (`node .claude/tools/backlog-check.mjs --check && node --test '.claude/tools/tests/*.test.mjs'`): backlog-check passed ("backlog: 5 items, no contradictions"); suite 1845 tests, 1835 pass, 10 fail. It ran red as the plan expects before Task 4. 49 baseline failures minus the 39 fixed here is 10, so nothing newly fails.
- Remaining failing files (all owned by later tasks, except the first):
  - backlog-view-unit.test.mjs ('--pane golden ...'): out of the plan's seven files
  - ledger-measures.test.mjs (T2), ledger-rebuild-real.test.mjs (5 tests, T2), rule-scope.test.mjs (T3), rules-compat.test.mjs (T3), step-close-measures-text.test.mjs (file-level, T4)
  - rules-text.test.mjs is not failing.
- backlog-view-unit: the failure is not agent-world data. The test builds its own synthetic S7 fixture inline, and the golden (fixtures/pane-text/server-S7.txt) is in this repo. The actual pane prints summary rows (did/found/differs/open/safe plus severity lists) where the golden expects "summary row hidden: acceptance re-run failed". The test also fails in /home/lestairon/projects/agent-world on main (7 pass, 1 fail), and the .claude/tools/lib and pane-text trees are identical at the tag and at agent-world HEAD, so it is a pre-existing golden-versus-code mismatch carried over by the extraction. It is a real defect in the test or the tool, not a missing-file problem, so a fixture copy will not fix it.

## Findings
- summary found / report Step 1: both say the 49 failures are over "the plan's seven files" and that no failing file lies outside the plan. backlog-view-unit.test.mjs is outside the plan, and rules-text.test.mjs (in the plan) did not fail, so the plan's file list is not what failed. The report's own list shows it. — rule: none — check: soft (minor)
- Task 4 as written ("a passing full suite", "any other failing file ... listed as out of plan") cannot reach a green suite while backlog-view-unit fails; the item's Done-when needs it green. The planner missed it, so this is an input gap, not a defect in this task. — rule: none — check: soft (minor)

pinned_values_unplanned: none
critical: none
important: none

full check: EXIT=1 (expected red: only files owned by T2 to T4 and the out-of-plan backlog-view-unit fail; the task's own file passes, no newly failing file)
amend: T4: the suite also fails in backlog-view-unit.test.mjs ('--pane golden', a golden-versus-code mismatch that exists in agent-world too); Task 4 needs a step to fix or drop it, or the "passing full suite" cannot be met
range: c6cb9e1..e6914e6
verdict: approved
fault: —
why: the task's file passes 39 of 39 on a byte-identical fixture, no assertion touched, and no file newly fails; the suite is still red on T2 to T4 files and one out-of-plan file
## Summary
did: fff-gate-proposal.test.mjs now runs its gate cases against a committed byte-identical fixture of the S27 fff-bash-gate under tests/fixtures/fff-bash-gate/, so all 39 of its tests pass standalone.
found: baseline was 49 failures (not 50): 39 in this file, 9 tests and one file-level failure over five more plan files, and 1 in backlog-view-unit.test.mjs, which the plan does not list and which also fails in agent-world (golden mismatch, not missing data); rules-text.test.mjs did not fail.
differs: none
open: backlog-view-unit's '--pane golden' failure is out of plan and blocks a green suite at Task 4.
safe: none; no pinned values changed, no assertion touched.

## Re-review 2

Scope: pass 1 found the code correct but full_check EXIT=1 because the plan's full check was the whole suite. Plan rev 2 (8a5d064) gives Task 1 its own check. No code change.

- `git diff e6914e6 8a5d064 --stat`: one file, docs/superpowers/plans/2026-12-06-core-tests-standalone.md (24 insertions, 18 deletions). No file under .claude/tools/tests/ changed, so Task 1's built files are untouched.
- Ran Task 1's full check exactly as plan rev 2 states it (backlog-check, then the suite minus the six files later tasks own, plus backlog-view-unit): backlog-check "5 items, no contradictions"; suite 1799 tests, 1799 pass, 0 fail, 0 cancelled. The exclusion list matches the plan's Task 1 line and adds no file beyond it.
- Findings from pass 1 (the two minor plan-input notes) are resolved by rev 2: the baseline now reads 49 with backlog-view-unit named, and Task 4 owns its golden.

critical: none
important: none
minor: none
pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: c6cb9e1..e6914e6
verdict: approved
fault: —
why: Task 1's own full check under plan rev 2 exits 0 (1799 of 1799 pass), and the plan revision touched no built file
## Summary
did: fff-gate-proposal.test.mjs now runs its gate cases against a committed byte-identical fixture of the S27 fff-bash-gate under tests/fixtures/fff-bash-gate/, so all 39 of its tests pass standalone.
found: baseline was 49 failures (not 50) over the plan's files plus backlog-view-unit, which the first plan missed; 39 were this file; the self-contained test still passes because the fixture holds no agent-world path.
differs: none
open: none
safe: none; no pinned values changed, no assertion touched.
