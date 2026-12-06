# F35 branch review

Range 74e4b6b..50b893a. Plan: docs/superpowers/plans/2026-12-06-preflight-checks-shipped-agents-only.md.

## Findings
critical: none
important: none
minor:
- preflight-installed.test.mjs never removes its mkdtemp directory (carried from task 2's review) — check: soft

## Review focus
- Lock first, then manifest, then all. An unreadable lock goes through readJson and comes back null, so it counts as absent; a CLI test pins this, including empty stderr.
- Manifest matching uses frameworkFiles' prefix-or-exact rule on '.claude/'+entry, with exclude honoured.
- missing: with a lock, it lists the lock's agent paths that are absent. With a manifest, it lists only exact (non-'/') entries.
- The install test runs <target>/.claude/tools/preflight.mjs, installed from the worktree at HEAD.
- Global constraints: none of the forbidden files is touched (lib/preflight-rules.mjs, lib/install.mjs, install.mjs, framework.json, examples/toy). No casts and no new dependencies. preflight stays read-only.

## Reviewed summaries
- T1 found ("this repo's preflight already exits 1 on pre-existing missing-path findings"): deferred. The plan's Owner decisions and F25-D1 send it to the owner in the step report as a candidate new item.
- T1 open: none. T2 found (the test fails at the pre-F35 ref): resolved, since it shows the test pins the fix. T2 open: none.

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: 74e4b6b..50b893a
verdict: approved
fault: —
why: full check passed (1406 tests) and every Done-when clause and Review Focus point holds; one minor remains

## Summary
did: preflight checks only shipped agents (lock files, else manifest include/exclude, else all) via shippedAgents in lib/preflight-agents.mjs, reports each absent shipped agent as missing-agent, and an install test into a toy copy proves both behaviours on the installed copy
found: this repo's own preflight already exits 1 on missing-path false positives (CLAUDE.md brace glob, absent lock, guarded-scope.md), unrelated to agent selection
differs: none
open: the missing-path false positives and F25-D1 go to the owner for a possible new item; the install test leaks its temp dir (minor)
safe: none
