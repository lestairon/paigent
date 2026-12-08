# Task 6 report

Commit: 25f94fe docs(F43): contract OpenCode lines and F42-D1; README and quickstart name OpenCode; trial log template

- Step 1: added "the docs name the OpenCode adapter and the trial log" to .claude/tools/tests/harness-contract-text.test.mjs; it failed first (C1. Spawn: OpenCode).
- Step 2: docs/harness-contract.md (eight OpenCode lines, intro names both adapters and install.mjs ... --harness opencode, Measures line per F42-D1), README.md (Try it bullet linking quickstart.md#2b-or-run-the-step-in-opencode, support line verbatim, OpenCode adapter bullets, install usage, Known limits sentence), docs/quickstart.md (prerequisite alternative, ## 2b with text fences only), CLAUDE.md install bullet (flags, the .opencode agents, commands and plugins directories in plain words), docs/opencode-trial.md (template).
- Focused tests: harness-contract-text, readme, graph-optional-text, toy-example: 24 pass, 0 fail.
- Step 3: full check task-6-check-1.log EXIT=0 (core 383 pass, tools 1542 pass, 0 fail); record task-6-check-1.json.
- F42-D1 taken. No next-task note (last task).

## Summary
did: the contract now tells an adapter author how OpenCode meets each of C1-C8 (generated <role>-<tier> agents, permissions globs incl. .worktrees/*/, plugin digest and read log, <server>_<tool> names, rev-parse root, harness:opencode fragment) and gives the measures' exit 2 (no transcript dir) and 1 (none in window); a reader can generate the adapter with sync . --harness opencode, run /step T1 in OpenCode per quickstart 2b, and fill docs/opencode-trial.md (C1-C8 rows, assumptions, friction)
found: exit codes confirmed at close-measures.mjs:234/237 and step-measures.mjs:273/277; the plugin takes args from the before-hook's output.args, so the trial assumption says so; preflight's CLAUDE.md findings are all pre-existing (F39-D2), none added
differs: README install block shows the new flags and its "nothing outside .claude/" sentence now says "Without --harness" (it would be false otherwise); the OpenCode bullet list has six bullets (agents, scope, command, plugin, fragments, MCP); trial header adds a Pipeline commit field; quickstart MCP prerequisite names opencode.json and codebase-memory-mcp_*
open: none
safe: no guarded scope; no pinned values changed; the replaced support line was only checked by includes('OpenCode')
