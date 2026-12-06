# Task 4 report

- Step 1: removed S35 read and test 'S35 Scope has exactly one Change under test line'; reason comment added.
- Step 2: PANE_TEXT_WRITE=1 run; git diff of goldens shows only summary-block lines changed; rerun without the env var passes.
- Step 3: full check log task-4-check-1.log, EXIT=0, 1848 pass.

## Summary
did: dropped the S35 item test and its read in step-close-measures-text with a reason comment (SKILL.md tests kept); regenerated the three server-*.txt pane goldens; unrestricted full check EXIT=0 (1848 pass, 0 fail).
found: golden diffs touch only the summary block: S7 and S9-P1 swap the hidden notice for did/found/differs/open/safe plus severity lines; S7-T1 adds the five summary lines under an empty summary heading.
differs: none
open: none
safe: no assertion weakened; no lib/server code touched; pinned values changed: the three pane goldens' summary blocks only.

## Fix wave 1 (branch review, important finding)

- Reproduced: the named test file passed 10 of 10 runs and the full suite 2 of 2 runs here, so the failure needs load. Isolated cause: a stress loop (150 temp repos: init, add, commit, then walk the tree with stat) hit the exact ENOENT stat .git/objects/maintenance.lock in 1 of 150 without the config and 0 of 150 with gc.auto=0 and maintenance.auto=false. Cause: git commit starts detached auto-maintenance, which creates and removes .git/objects/maintenance.lock while the test's listing() walks .git.
- Fix (tests only): the git helper in backlog-view-rules, backlog-view-now, backlog-view-server and backlog-view-unit (all four walk .git in listing()) now passes -c gc.auto=0 -c maintenance.auto=false, with a one-line comment saying why. backlog-view-git already skips .git in its listing. No assertion changed.
- After: the four files 10 of 10 pass; unrestricted full check run 3 times, EXIT=0 each (1848 pass, 0 fail).

## Summary
did: dropped the S35 item test and its read in step-close-measures-text with a reason comment (SKILL.md tests kept); regenerated the three server-*.txt pane goldens; fix wave 1 turned off git auto-maintenance (gc.auto=0, maintenance.auto=false) in the git helper of the four backlog-view tests that list a temp repo's .git, removing the maintenance.lock ENOENT race; unrestricted full check EXIT=0 three times (1848 pass, 0 fail).
found: golden diffs touch only the summary block (S7 and S9-P1 swap the hidden notice for the five summary lines plus severity lines; S7-T1 adds the five lines under an empty heading); the flake is git's detached auto-maintenance lock vanishing during listing(), reproduced 1 of 150 in a stress loop, 0 of 150 with the config, and not reproducible by running the suite itself here.
differs: none
open: none
safe: no assertion weakened; no lib/server code touched; pinned values changed: the three pane goldens' summary blocks only (from the task, not the fix).
