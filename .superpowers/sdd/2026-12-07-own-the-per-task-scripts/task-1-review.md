# Task 1 review

Checked the diff 050d1c2..2c91301 against Task 1 and ran the plan's full check (revision 2, no preflight) on HEAD b0cbc46. HEAD adds only the plan revision on top of 2c91301.

full check: EXIT=0
amend: none

Findings:
- note task-2-prep line numbers are off: SddError is at repo.ts:5 (note says 6), repoRoot at repo.ts:25 (note says 23), runMain at repo.ts:51 (note says 52), workspaceFor at workspace.ts:6 (note says 7). Names, signatures and behaviour are right. — check: soft (minor)
- Step 2 (red run) was skipped, so the tests were never seen failing. The 7 tests cover every case Step 1 lists and now pass. — check: soft (minor)
- summary found/open: the preflight failure is out of this task's scope, and revision 2 removed preflight from the check. The open line is already resolved by that revision. — check: soft (minor)
- No casts, no any. Entry-module guard, collision suffixes, adoption, create-only .gitignore and exit code 2 behave as the plan says. pinned_values_unplanned: none.

range: 050d1c2..2c91301
verdict: approved
fault: —
why: full check EXIT=0 and the commit meets Task 1's text; only minor line-number and skipped-red-run notes.

## Summary
did: Added .claude/tools/sdd/repo.ts (repoRoot, parseDirFlag, SddError, runMain) and workspace.ts (workspaceFor plus CLI) with upstream plan-path marker, collision suffixes, adoption and create-only .gitignore; 7 tests in sdd-workspace.test.mjs.
found: preflight.mjs --quiet fails on main itself, so plan revision 2 dropped it from the full check; the check now exits 0 (1413 tests pass).
differs: red run of Step 2 skipped; no check record written.
open: none
safe: none
