# Task 6 review: Docs: contract, README, quickstart, CLAUDE.md and the trial log

Range 324ff15..25f94fe (one commit, 25f94fe). Read the review package; checked the docs' claims against the code they describe: `.claude/tools/lib/opencode-adapter.mjs` (DEFAULT_MODELS line 17, permission rules lines 36-48), `.claude/adapters/opencode/plugins/pipeline.js` (digest rule line 26, session-digest.sh line 63, tool.execute.before/after lines 106/112, ctx directory fallbacks line 42), `.claude/adapters/opencode/commands/step.md` (`!` blocks lines 9/13/17, blocking-spawn row line 29), `close-measures.mjs` lines 234/237 and `step-measures.mjs` lines 273/277 (exit 2 for an unreadable transcripts directory, 1 for none matched).

## Spec

Every brief item is present:
- Test: one new test in `harness-contract-text.test.mjs` asserts each brief bullet (C1-C8 OpenCode lines, the four contract words, the absent `and exit 1: not recorded`, Try it, the support line, the quickstart heading, the trial log's C1-C8 rows and `## Friction`).
- Contract: eight `- **OpenCode:**` lines whose content matches the generator, plugin and command (planner denies bash, saboteur denies edit, all deny subagent; `<dir>/**` and `.worktrees/*/<dir>/**` allows after `edit *` deny; digest after `--- backlog digest ---`; rev-parse block). The intro names both adapters and `install.mjs … --harness opencode`; the Measures line states exit 2 and exit 1 per F42-D1, matching the code. Every `- **Claude Code:**` line is kept.
- README: Try it bullet with a resolving anchor (`#2b-or-run-the-step-in-opencode` matches the heading `## 2b. Or run the step in OpenCode`), the support line verbatim, a six-bullet OpenCode list, Known limits keeps `**Tied to Claude Code.**` plus one sentence; five `## ` headings and the Prerequisites bullet kept.
- Quickstart: `## 2b` with `text` fences only, the sync command, `opencode` at the root, `/step T1`, optional MCP in `opencode.json`, logging in `docs/opencode-trial.md`; prerequisites name OpenCode as an alternative. The default models it names match DEFAULT_MODELS; "eight agents" is 4 roles x 2 tiers.
- CLAUDE.md: install bullet carries both flags and names the generated directories in plain words without backticks, as the brief requires for preflight's missingPaths.
- Trial log: header fields, C1-C8 table, the seven assumptions the brief lists, empty Friction table.

Additions beyond the brief (README install block flags, "Without `--harness`" sentence, Pipeline commit header field, quickstart MCP naming) are each needed to keep the docs true and are declared under `differs:`.

## Findings

critical: none
important: none
minor:
- docs/quickstart.md:83: the `text` fence shows `--model opus=<provider/model>` as the command to run; pasted into a shell the `<` is a redirection. The prose says the flags are optional and the brief prescribed this form, so it is polish only (e.g. a line showing the command without the flags). — check: soft

pinned_values_unplanned: none (no golden hash or pinned constant changed; the only test edit is the new test, which the task names).

## Check

`check-record.mjs verify --task 6 --tip 25f94fe` exited 0 (record task-6-check-1.json): node pass 1925, fail 0 (core 383 + tools 1542, matching the report); the log's last lines end `ℹ fail 0` and `EXIT=0`. Not rerun.

## Summary check

All five lines checked against the diff and code: the exit-code line numbers in `found:` are right (close-measures.mjs:234/237, step-measures.mjs:273/277); `differs:` lists every departure; `safe:` is right (the old test only checked `includes('OpenCode')` in Harnesses, which still holds). No note path (last task).

full check: EXIT=0 (record task-6-check-1.json)
amend: none
range: 324ff15..25f94fe
verdict: approved
fault: —
why: every brief docs item is built and matches the generator, plugin, command and measures code; check record verifies EXIT=0 (node 1925 pass, 0 fail); one minor quickstart polish

## Summary
did: the contract now tells an adapter author how OpenCode meets each of C1-C8 (generated <role>-<tier> agents, permissions globs incl. .worktrees/*/, plugin digest and read log, <server>_<tool> names, rev-parse root, harness:opencode fragment) and gives the measures' exit 2 (no transcript dir) and 1 (none in window); a reader can generate the adapter with sync . --harness opencode, run /step T1 in OpenCode per quickstart 2b, and fill docs/opencode-trial.md (C1-C8 rows, assumptions, friction)
found: exit codes confirmed at close-measures.mjs:234/237 and step-measures.mjs:273/277; the plugin takes args from the before-hook's output.args, so the trial assumption says so; preflight's CLAUDE.md findings are all pre-existing (F39-D2), none added
differs: README install block shows the new flags and its "nothing outside .claude/" sentence now says "Without --harness" (it would be false otherwise); the OpenCode bullet list has six bullets (agents, scope, command, plugin, fragments, MCP); trial header adds a Pipeline commit field; quickstart MCP prerequisite names opencode.json and codebase-memory-mcp_*
open: none
safe: no guarded scope; no pinned values changed; the replaced support line was only checked by includes('OpenCode')
