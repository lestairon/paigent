# Task 4 review

Record task-4-check-1.json verified for fffd6fe (node pass 1841, fail 0; log tail ends EXIT=0), consistent with the report.

The brief asks for the token rows (default config, `{"ledger":"led"}` including the worktree, malformed config, literal args, exit 0) and for the install text. Both are in the diff. The Review Focus asks for tests of an unknown token, `..` and absolute config values, and a token in a worktree. Those are covered too (guard-write-scope.test.mjs, tokenRows).

## Findings
critical: none
important: none
minor:
- .claude/hooks/guard-write-scope.sh:41 repeats the three default roots that artifact-paths.mjs already holds, so the defaults now live in two places that can drift. The hook needs them because the reader may fail to load, so the copy is defensible. Task 6's Review Focus grep will list this line, and it counts as "text that names the default as default". — check: soft
- .claude/hooks/guard-write-scope.sh (deny reason) shows the raw tokens (`@ledger`) and not the directories they resolved to, so a denied agent does not see where it may write. — check: soft

pinned_values_unplanned: none (the install-cli HOOK_BLOCK line was re-pinned, and the plan asks for that change)

full check: EXIT=0 (record task-4-check-1.json)
amend: none
range: cf198fb..fffd6fe
verdict: approved
fault: —
why: every brief and Review Focus case is built and tested; the record verified EXIT=0; only polish findings

## Summary
did: guard-write-scope.sh resolves @plans/@specs/@ledger through <ROOT>/.claude/core/lib/artifact-paths.mjs (also inside task worktrees), falls back to defaults on any config or reader error, exits 0; install prints `guard-write-scope.sh" @plans @ledger` plus a line saying the tokens read .claude/paths.json
found: the hook's node -e is CommonJS, so the ESM reader is loaded by dynamic import() in an async stdin handler; install-cli.test.mjs pinned the exact old printed line
differs: tests and implementation were written in one pass (no separate red run); an unknown token (e.g. @nope) allows nothing
open: none
safe: install-cli.test.mjs HOOK_BLOCK example line re-pinned to the new exact text, plus the added paths.json line
