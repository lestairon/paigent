# Branch review: F2 core tests standalone (40ec9cf..b9addf8)

Checks run in the worktree:
- full check (backlog-check --check && node --test tests/*.test.mjs): run 1 EXIT=1, run 3 EXIT=1; the suite alone (run 2) EXIT=0. Both failures are one test: backlog-view-rules.test.mjs "the snapshot reads step specs and child scopes (server --dump)", ENOENT stat on /tmp/backlog-view-rules-*/repo/.git/objects/maintenance.lock (a race with git's background auto-maintenance in the test's temp repo while it is listed or removed). The branch does not touch that file; the failure is intermittent (2 of 3 runs).
- backlog-check --check: exit 0 (5 items, no contradictions).
- validate-plan on the plan: exit 0.

Reviewed task summaries:
- T1 found (baseline 49, backlog-view-unit missed): resolved in 8a5d064 (plan rev 2) and b9addf8 (goldens). open: none.
- T2 found (pre-S40 ledgers fixtured, not dropped): resolved, fixtures/ledger-rebuild/aw/. open: none.
- T3 found (no new findings from 70 plans): resolved, no sweep dropped. open: none.
- T4 found (golden diffs touch summary block only): resolved, named in Task 4 Step 2. open: none.

Done when: fixtures name source/tag per task reviews; S35 drop carries a reason comment; code edits only under .claude/tools/tests/ (plus plan, item, ledger, backlog.md). Remaining test references to .superpowers/sdd, docs/superpowers/plans and items/S* write into temp repos, not real agent-world data. "The suite passes here" does not hold reliably.

## Findings
critical: none
important:
- the full check does not pass reliably: backlog-view-rules.test.mjs fails intermittently on a git maintenance.lock ENOENT in its temp repo (2 of 3 full runs), so the item's "suite passes here" is not met; a fix is to disable auto maintenance in the test's temp repo (git config maintenance.auto false / gc.auto 0) or make the listing tolerate a vanishing file — check: hard
minor: none

pinned_values_unplanned: none (pane goldens are named in Task 4 Step 2)

full check: EXIT=1
amend: none
range: 40ec9cf..b9addf8
verdict: changes_requested
fault: context
why: the unrestricted full check ended EXIT=1 twice on a flaky backlog-view-rules temp-repo git race the plan did not cover

## Summary
did: four core test files read committed agent-world fixtures (fff gate, ledgers, rule plans), the S35 item test dropped with a reason, three pane goldens refreshed; plan, item and ledger updated.
found: backlog-view-rules.test.mjs fails intermittently (git maintenance.lock ENOENT in its temp repo), so the full check reached EXIT=1 in 2 of 3 runs here.
differs: none
open: the flaky backlog-view-rules test must be made stable before the suite passes standalone reliably.
safe: no assertion weakened; pinned values changed only the three pane goldens' summary blocks named in the plan; no saboteur or economy scope.
