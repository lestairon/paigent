# Task 1 review

Commit range 7324bab..e09862f: README.md (70 lines) and .claude/tools/tests/readme.test.mjs (90 lines). Nothing else changed (git diff --stat checked; no framework.json, quickstart, toy, CLAUDE.md or existing-test change).

## Checks run
- check-record.mjs verify accepted task-1-check-1.json for tip e09862f (reuse true, node pass 1760 / fail 0, last log line EXIT=0). I did not rerun the full check.
- I ran readme.test.mjs on its own: 6 pass, 1 skipped (licence match, LICENSE absent, as the plan allows).

## Review Focus
- Five Done-when parts are present: thesis, seven numbered principles matching the owner-approved draft (2026-12-06), Claude Code section, known limits, licence MIT (owner answered MIT).
- Claude Code section checked against the repo: agents (planner, implementer, reviewer, saboteur) exist; skills/step/SKILL.md exists; hooks session-digest.sh, read-log.sh and guard-write-scope.sh exist and do what the README says; guard-write-scope.sh is wired in the planner and reviewer frontmatter, and in the toy's settings.json, not in this repo's settings.json (the README is right; the plan's "wired in settings.json" wording is loose); prerequisites match quickstart facts; the installer text matches CLAUDE.md.
- Known limits: local only, main is the pinned release, the /step half is not machine-checked, the F25-D1 gap (item F25 records it), the Claude Code and add-on dependence, and no measured benefit claimed. All are honest and sourced.
- No quickstart command is duplicated. "Saboteur" is defined at first use (principle 6); rung, lane and ledger do not appear.
- The test is meaningful: it checks headings, exactly seven ordered items, link targets outside code fences (at least 2), the deny pattern and agent-world, and the licence match (skipped while LICENSE is absent).

## Findings
- minor: Thesis last sentence ("where the repo holds data it says so instead of quoting it") is slightly vague; it overclaims nothing, so no change needed. — rule: none — check: soft
- minor: plan Review Focus says hooks are "wired in settings.json"; only two of the three are. The README states the real wiring; a planner-input imprecision, not a unit fault. — rule: none — check: soft

## Summary check
All five implementer lines are accurate. differs: the README names LICENSE in plain text and does not link it, as Task 2 will create it; this is fine.

pinned_values_unplanned: none
full check: EXIT=0 (record task-1-check-1.json)
amend: none

range: 7324bab..e09862f
verdict: approved
fault: —
why: Check record verified (EXIT=0, 1760 pass); README and its test meet the task and the Review Focus, and the Claude Code claims match the repo.

## Summary
did: Added README.md (thesis, the seven approved principles, a Claude Code section separating portable core from adapter, known limits incl. F25-D1, MIT licence, links to quickstart and toy) and readme.test.mjs checking headings, seven principles, links, deny pattern and agent-world, and licence match (skipped until LICENSE exists).
found: The planner's wording "hooks wired in settings.json" is only partly true: guard-write-scope.sh is wired in agent frontmatter; README states that.
differs: README mentions LICENSE as plain text, not a link, so the link test passes before Task 2.
open: none
safe: none
