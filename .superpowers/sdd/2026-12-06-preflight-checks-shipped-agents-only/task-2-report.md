# Task 2 report

Added `.claude/tools/tests/preflight-installed.test.mjs`: copies `examples/toy/` to a temp dir, runs `install.mjs init <tmp> --source <repo> --ref HEAD`, adds `.claude/agents/my-agent.md` without frontmatter, runs the installed `<tmp>/.claude/tools/preflight.mjs --root <tmp>` (exit 0, no line naming my-agent), deletes `reviewer.md` (exit 1, exactly one `missing-agent` line naming reviewer.md, still nothing about my-agent).

Step 2: passes at HEAD. Run once by hand with the ref set to 74e4b6b (pre-F35, via a temporary env override, since removed): it failed with `my-agent.md: bad-frontmatter` and exit 1. The committed test uses the literal ref HEAD.

Full check: EXIT=0 (task-2-check-1.log, record written: ok).

## Summary
did: added a test that installs the framework from HEAD into a copy of the toy project and shows the installed preflight exits 0 with a frontmatter-less project agent, then exits 1 with a missing-agent line once reviewer.md is deleted
found: at the pre-F35 ref the same test fails on my-agent.md bad-frontmatter, so it pins the fix
differs: none
open: none
safe: none
