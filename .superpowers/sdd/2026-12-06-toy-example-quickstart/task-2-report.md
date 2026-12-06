# Task 2 report

Commit 7d6b91e (task 1 was 76b420a). Files: docs/quickstart.md (new), .claude/tools/tests/toy-example.test.mjs, CLAUDE.md (one line).

Test first: the test was rewritten to read docs/quickstart.md and failed with ENOENT on the missing doc. Then the doc and the CLAUDE.md line were written; the test passed. Full check: task-2-check-1.log ends EXIT=0 (1387 tests, 0 fail), record task-2-check-1.json.

How the test works: it extracts the single sh fence (fails on zero or several), drops comments and blank lines, and runs each remaining line with bash -c in a temp dir. Because each bash -c is a fresh shell, assignment and cd lines are carried into later lines as a preamble. PIPELINE is overridden to the worktree path and TOY to the temp copy path; git identity and maintenance flags come from env (GIT_AUTHOR_*, GIT_CONFIG_COUNT). It keeps the byte-identical settings.json check against examples/toy, the three-hook match, and checks the lock, preflight and step skill exist after install.

Not done by design: plan step 4 (live run) is the orchestrator's. No prep note (last task).

Doc content: prerequisites (Node, git with identity, Claude Code, superpowers plugin, codebase-memory MCP, a pipeline checkout), one sh block, the in-session part (open at the toy root, index, /step T1, owner stops), what to see after, and a troubleshooting list. It tells the reader to copy the toy as is and states that preflight refuses a project without guarded-scope.md and the three directories; it does not call guarded scope optional.

Unverified claims in the doc, for the live run: that Claude Code asks to approve hooks/permissions; that "ask Claude to index this repository" is enough to call index_repository; the owner-stop list is taken from /step section 3 and the split-proposal flow; no minimum Node version is pinned anywhere in the repo, so the doc says a current release (built on v24).

## Summary
did: docs/quickstart.md (prerequisites, one sh block of setup commands with PIPELINE and TOY, the in-session /step T1 part, the result to see) and a smoke test that runs that block's lines, plus a CLAUDE.md pointer line
found: each line runs in a fresh shell, so the test carries variable and cd lines as a preamble; the doc needed TOY as a second variable to give the test a target dir
differs: none; the test also overrides TOY besides PIPELINE, and the doc names no minimum Node version because the repo pins none
open: live /step run (plan step 4) is left to the orchestrator; doc claims about Claude Code's hook approval prompt and the indexing request are unchecked until then
safe: none

## Branch fix wave 2

Commit 0a58af6. docs/quickstart.md section 2 step 1 now reads "Claude Code first asks whether you trust the folder; answer yes (the project's hooks run only once you do)." in place of the sentence that told the reader to approve hooks and tool permissions. No other line of the doc mentions approving hooks or permissions (searched for approve and permission: none left). Full check: task-2-check-2.log ends EXIT=0 (1387 tests, 0 fail), record task-2-check-2.json.

## Summary
did: docs/quickstart.md (prerequisites, one sh block of setup commands with PIPELINE and TOY, the in-session /step T1 part, the result to see) and a smoke test that runs that block's lines, plus a CLAUDE.md pointer line; fix wave 2 made the doc name the trust-folder question as the only prompt Claude Code asks at open (answer yes; the hooks run once you do) and dropped the claim of a hooks/permissions approval
found: each line runs in a fresh shell, so the test carries variable and cd lines as a preamble; the doc needed TOY as a second variable to give the test a target dir; the approval sentence appeared once in the doc
differs: none; the test also overrides TOY besides PIPELINE, and the doc names no minimum Node version because the repo pins none
open: none
safe: none
