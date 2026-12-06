# Task 2 review

Commit 50b893a adds only .claude/tools/tests/preflight-installed.test.mjs (48 lines, new). It matches the brief: copy examples/toy, install.mjs init --source <repo> --ref HEAD, add a frontmatter-less my-agent.md, run the installed <target>/.claude/tools/preflight.mjs (exit 0, no my-agent line), delete reviewer.md (exit 1, exactly one missing-agent line naming reviewer.md, nothing about my-agent). Review Focus item "runs the installed copy" holds. NODE_TEST_CONTEXT is stripped from the child env, which is correct for a nested node run. No pinned values, no edits to protected files. I re-ran the test: pass.

Findings
- minor: the temp directory made by mkdtempSync is never removed (no cleanup after the test); harmless, matches no plan requirement. — check: soft
- The implementer's by-hand run of the pre-F35 ref (fails on my-agent.md bad-frontmatter) is not reproducible from the commit; accepted from the report, since the pass at HEAD plus the assertion on a project agent without frontmatter is consistent with it. — check: soft (minor)

Summary check: all five lines match the diff and the plan.
Note check: no note for a later task (task 2 is the last).

full check: EXIT=0 (record task-2-check-1.json)
amend: none

range: bf0d6bc66bb5f8dcb7dc44d8733bcc26a7808c96..50b893aeccea49f2d86e7294e420689771ef3404
verdict: approved
fault: —
why: the test installs from HEAD, runs the installed preflight, and covers both the passing and the missing-shipped-agent cases; the record verified with 1406 pass, 0 fail

## Summary
did: added a test that installs the framework from HEAD into a copy of the toy project. The installed preflight exits 0 with a frontmatter-less project agent, then exits 1 with one missing-agent line naming reviewer.md once that file is deleted.
found: at the pre-F35 ref the same test fails on my-agent.md bad-frontmatter, so it pins the fix
differs: none
open: none
safe: none
