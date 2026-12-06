# Task 4 review

Checked: every golden hunk lies inside the summary block (between `summary` and `ladder`); no other line changed. The goldens are what the pane prints: the suite passes without PANE_TEXT_WRITE, so the golden bytes equal unit-pane output for the synthetic data with SUMMARY_ROW=true. S35 test and its readFileSync removed with a reason comment; SKILL.md tests unchanged. No assertion weakened. Goldens are named in the plan (Task 4 Files and Step 2): pinned_values_unplanned empty.

## Findings
none

full check: EXIT=0
amend: none
range: 22c0cef..b9addf8
verdict: approved
fault: —
why: golden hunks confined to the summary block and match pane output, S35 drop has a reason, full suite 1848/0 EXIT=0

## Summary
did: dropped the S35 item test and its read in step-close-measures-text with a reason comment (SKILL.md tests kept); regenerated the three server-*.txt pane goldens; unrestricted full check EXIT=0 (1848 pass, 0 fail).
found: golden diffs touch only the summary block: S7 and S9-P1 swap the hidden notice for did/found/differs/open/safe plus severity lines; S7-T1 adds the five summary lines under an empty summary heading.
differs: none
open: none
safe: no assertion weakened; no lib/server code touched; pinned values changed: the three pane goldens' summary blocks only (named in the plan's Task 4 Step 2).

## Fix wave 1 re-review

Checked: the fix commit f34ebb0 touches only .claude/tools/tests/ (four backlog-view-*.test.mjs git helpers, 8 insertions and 4 deletions; the review diff shows only the added comment and the two -c flags, no assertion changed). Every test file that walks a temp repo's .git is covered. Those are backlog-view-now, backlog-view-rules, backlog-view-server and backlog-view-unit. backlog-view-git and backlog-write-cli, backlog-write-gaps and backlog-write-step skip .git explicitly in their listings. The other files that run git init (unit-pane-notice, backlog-cli, backlog-write-rebuild, cargo-run-gate, check-record, close-measures-cli, deferred-backfill-cli) do not list .git: they only mkdir, write or rmSync. The fix addresses the cause, git's detached auto-maintenance creating .git/objects/maintenance.lock mid-listing. The gc.auto=0 and maintenance.auto=false flags are passed on every helper call, and the helper runs git init too, so they apply from the first command. The server file's helper has no env arg; the flags are the same.

Full check runs (unrestricted, 3 times): EXIT=0, EXIT=0, EXIT=0 (1848 tests, 1848 pass, 0 fail).

## Findings
none (minor, not opened: rmSync of temp repos in check-record, cargo-run-gate, unit-pane-notice and close-measures-cli could in theory meet a lingering maintenance process; none list the tree, and rmSync with force has not flaked)

full check: EXIT=0
amend: none
range: b9addf8..f34ebb0
verdict: approved
fault: —
why: all four tests that walk a temp repo's .git now disable auto-maintenance, no assertion changed, tests only, three full checks EXIT=0 (1848/0)

## Summary
did: dropped the S35 item test and its read in step-close-measures-text with a reason comment (SKILL.md tests kept); regenerated the three server-*.txt pane goldens; fix wave 1 turned off git auto-maintenance (gc.auto=0, maintenance.auto=false) in the git helper of the four backlog-view tests that list a temp repo's .git; unrestricted full check EXIT=0 three times (1848 pass, 0 fail).
found: the other git-using tests either skip .git in their listings or never list the tree, so the four-file fix covers every listing of a temp repo's .git.
differs: none
open: none
safe: no assertion weakened; only .claude/tools/tests/ edited; no pinned values changed by the fix (the pane goldens' summary blocks came from the task).
