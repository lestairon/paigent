# Task 6 review

Diff matches the Task 6 Files list: guard args are tokens (planner.md:29, reviewer.md:27), the role wording carries the paths.json key and default, the /step plan lookup names the plans directory from `.claude/paths.json`, README Known limits states the spec-rules auto-load limit, CLAUDE.md has the paths.json line. The new test checks the guards, that no shipped agent or skill backticks a default root, and that each file names .claude/paths.json. Summary lines are accurate against the diff.

## Findings
critical: none
important: none
minor:
- SKILL.md 2.4/2.6/2.7 say "the context pack, default .superpowers/sdd/context-packs/<id>.md" without naming the ledger directory as 2.3 does. A reader with a configured ledger has to infer the path from 2.3. The test pins the literal, so this wording is acceptable. — check: soft

pinned_values_unplanned: none

full check: EXIT=0 (record task-6-check-1.json)
amend: none
range: d16ca6b..aa07291
verdict: approved
fault: —
why: approved; text and guards match Task 6, new test asserts it, check record verified EXIT=0 (1845 pass)
## Summary
did: planner and reviewer guards use @plans @ledger; planner, reviewer, implementer and /step text name the plans and ledger directories by role with the .claude/paths.json key and default (unbackticked); README Known limits and CLAUDE.md describe .claude/paths.json; new artifact-paths-text.test.mjs
found: step-read-ahead-text.test.mjs asserts the literal .superpowers/sdd/context-packs/<id>.md in SKILL items 2.3, 2.4, 2.6, 2.7, so /step keeps it as unbackticked "default ..." text
differs: SKILL.md:597 deferred template now reads `<ledger>/<plan>/branch-review.md`
open: none
safe: no pinned values; no guarded-scope paths touched

## Re-review 1

Finding (important, `.claude/paths.json` in backticks read by preflight as a missing path): ADDRESSED. The backticks are gone in .claude/agents/implementer.md:16, .claude/agents/planner.md:29, .claude/agents/reviewer.md:27, .claude/skills/step/SKILL.md:131 and :167, and CLAUDE.md (Artifact paths bullet). Each now writes the file plain, with the key in backticks (`ledger`, `plans`). `node .claude/tools/preflight.mjs` in the worktree shows exactly the 7 baseline findings (CLAUDE.md brace path, CLAUDE.md framework.lock.json, guarded-scope.md x5 in CLAUDE.md, SKILL.md, implementer, planner, reviewer). The first toy test ("the quickstart sh block runs: the toy installs, passes the backlog check, preflight and its own tests") passes in the full run (log line 1462). artifact-paths-text.test.mjs matches the plain string, so "the text names .claude/paths.json" still passes and still checks the text. No fix-introduced breakage: the diff is 6 one-line backtick removals in 5 files.

Check: check-record verify exited 1 (the worktree has Task 7's uncommitted toy-example.test.mjs change, so the record is not clean-at-review). I ran the full check myself on a clone of 78c6190 in the scratchpad (local main fetched into the clone for backlog-check): core pass 383 fail 0, tools pass 1462 fail 0, last line EXIT=0 (log /tmp/claude-1000/s/128630487011/scratchpad/fullcheck2-78c6190.log). The fix report names its covering tests (toy-example quickstart test, the installed-preflight test, artifact-paths-text 3 tests) and its counts match mine.

Out-of-scope observations: README is not scanned by preflight and keeps backticks; harmless. The pre-existing 7 baseline findings are F39-D2.

full check: EXIT=0
amend: none
range: aa07291..78c6190
verdict: approved
fault: —
why: backticks removed everywhere preflight scans, preflight back to the 7 baseline findings, toy test passes, full check EXIT=0 on a clean clone of the tip

## Summary
did: agents and /step name the plans and ledger directories by role with the .claude/paths.json key and default; guards use @plans @ledger; README and CLAUDE.md describe .claude/paths.json, now written unbackticked in scanned files so preflight does not flag it
found: preflight reads any backticked .claude/ path as a required file, and install-based tests read the committed ref, not the working tree
differs: SKILL.md:597 deferred template reads `<ledger>/<plan>/branch-review.md`; fix-round check ran after its commit (install tests need it)
open: none
safe: no pinned values; no guarded-scope paths touched
