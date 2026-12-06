# Task 2 report

Commit b08c551 "F34: study-refs CLI with dry-run, apply and scan": scripts/study-refs.mjs, scripts/study-refs-leave.json, .claude/tools/tests/study-refs-cli.test.mjs. git diff --cached and git show --name-only list exactly these three files; nothing else swept in.

- Red: the CLI test failed before the script existed (exit 1). Green: 8/8 (t2-green.log).
- Tests cover dry-run (writes nothing, csv untouched), apply twice (second total 0), scan before/after apply with sibling present (counts sum to total), sibling absent (unchecked, exit 0), sibling lacking S14 (unknown, exit 1), worktree root resolving agent-world beside the main checkout, listed and dead leave entries, binary skip.
- Step 4 real tree, read-only: dry-run exit 0, 1187 changed lines; no glued insertion like pane-agent-world:S19 (one hit is pre-agent-world:S24, a reference per ruling (a)); no prefixed S1/S3/S5 in the three economy dirs; scan exit 1 only from references, no dead leave keys; git status docs/studies clean. No library fix needed.
- Scan total counts all tokens including prefixed; per-class lines sum to it.
- Full check: task-2-check-1.log EXIT=0 (1911 pass, 0 fail); record task-2-check-1.json written.

## Summary
did: scripts/study-refs.mjs walks docs/studies (sorted, NUL-byte files skipped and counted): dry-run prints file:line with -/+ lines and a total, --apply writes only changed .md files, --scan lists non-prefixed tokens with class counts and total, fails on reference or a dead leave key, and checks prefixed ids via siblingLookup (absent -> unchecked, exit 0; missing id -> unknown, exit 1); leave file and 8 CLI tests
found: the leave ruling names three tokens (line 94 S1; line 575 S1 and S10), so the leave file holds three entries, not "two"; real tree dry-run 1187 changed lines, scan classes reference 2358, listed 3, code 282, quote 32, metric 45, path 11, link 1, not-prose 4117 (total 6849), no dead keys; agent-world resolves from the worktree but its items parse to "checked: 0 ids" while nothing is prefixed yet
differs: added a --leave <file> option (default the committed leave file) so fixture trees are not failed by the real tree's leave keys
open: none (minor from Task 1 review: dead variable pre in study-refs.test.mjs:134, outside this task's Files)
safe: no agent-world writes, read-only real-tree runs (git status of docs/studies empty), no pinned values changed, commit b08c551 holds only the three named files
