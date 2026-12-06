# Task 1 report

Wrote `.claude/tools/tests/readme.test.mjs` first (6 tests failed with no README, licence-match skipped), then `README.md` (Thesis, Principles with the 7 owner-approved items, Try it linking docs/quickstart.md and examples/toy/, What is specific to Claude Code, Known limits, Licence = MIT). Full check ran to EXIT=0 (log task-1-check-1.log, record task-1-check-1.json). Commit e09862f.

Notes
- The README names the LICENSE file in plain text and does not link it: a link would fail the relative-link test until Task 2 creates LICENSE. Task 2 may leave this as is.
- The licence-match test is skipped while LICENSE is absent; it reads the first line of LICENSE and expects it to name MIT (e.g. "MIT License").
- guard-write-scope.sh is wired from the planner and reviewer agent frontmatter (and in the toy's settings.json), not in this repo's settings.json; the README says so.
- No file outside README.md and readme.test.mjs changed.

## Summary
did: Added README.md (thesis, the seven approved principles, a Claude Code section separating portable core from adapter, known limits incl. F25-D1, MIT licence, links to quickstart and toy) and readme.test.mjs checking headings, seven principles, links, deny pattern and agent-world, and licence match (skipped until LICENSE exists).
found: The planner's wording "hooks wired in settings.json" is only partly true: guard-write-scope.sh is wired in agent frontmatter; README states that.
differs: README mentions LICENSE as plain text, not a link, so the link test passes before Task 2.
open: none
safe: none
