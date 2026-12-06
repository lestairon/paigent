# Branch review: F26 Write the README

Range a13fef9..87d8410 (work: e09862f, 87d8410). Full check run by the reviewer: core 367 pass, tools 1394 pass, 0 fail, 0 skipped.

## Reviewed summaries
- Task 1 found (guard-write-scope.sh wired in agent frontmatter): resolved in README.md, Claude Code section.
- Task 1 open: none. Task 2 found (licence test reads the first line): resolved, acceptable for the plan's licence-match check; Task 2 open: none.

## Review Focus
- All five Done-when parts present; principles match the owner-approved draft; licence MIT matches LICENSE.
- Claude Code section accurate (hooks, agents, /step, prerequisites, settings wiring left to the project).
- Known limits cover local-only, main as pinned release, /step not checked by node --test, F25-D1.
- No quickstart command duplicated: README's install usage lines are generic synopsis (from CLAUDE.md), not the quickstart's command.
- No change to framework.json, shipped files, quickstart, examples/toy, CLAUDE.md or existing tests.

## Findings
none

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: a13fef9..87d8410
verdict: approved
fault: —
why: all five README parts present and accurate, licence matches, full check EXIT=0

## Summary
did: Added README.md (thesis, the seven owner-approved principles, a Claude Code section separating the portable core from the adapter, known limits including F25-D1, MIT licence, links to docs/quickstart.md and examples/toy/), LICENSE (standard MIT, Copyright (c) 2026 Fernando Nieto) and .claude/tools/tests/readme.test.mjs checking sections, principles, links, the deny pattern and agent-world, and the licence match.
found: guard-write-scope.sh is wired in agent frontmatter, not settings.json; the README says so. The licence test reads only LICENSE's first line.
differs: README names LICENSE as plain text, not a link.
open: none
safe: none
