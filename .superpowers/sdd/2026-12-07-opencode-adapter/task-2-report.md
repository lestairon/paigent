# Task 2 report: OpenCode /step command

Commit 6bf8987 (one commit). Files: .claude/adapters/opencode/commands/step.md (new), .claude/tools/tests/opencode-command-text.test.mjs (new).

## What was built
- The command: frontmatter with `description:` only; `Run /step for: $ARGUMENTS`; three labelled `!` lines (project root, configuration gate, backlog digest); an instruction to load the `step` skill through the table; a ten-row translation table; a closing paragraph saying the skill's `!` gate line and `allowed-tools` do not run on OpenCode.
- The test (7 cases): description line, `$ARGUMENTS`, step skill named, exactly the three `!` lines with their commands, every idiom in the table rows, all eight agent names, no harness marker, and every `.claude/tools|skills` path the command names exists.
- Failing-first: the test was written with the command; with the command moved away it failed (exit 1), with it present it passes (7/7).

## Check
Full check: task-2-check-1.log, EXIT=0, core 383 pass, tools 1512 pass, 0 fail. Record task-2-check-1.json written.

## Notes
- spawn-wait exit codes in the table (0 done, 1 LOST, 2 usage, 3 waiting) were checked against spawn-wait.mjs line 6.
- The table says a `fable` tier has no agent here and tells the orchestrator to ask the owner; the plan names only opus and sonnet agents.
- The async_launched row states the C1 "does not block" assumption as unverified, as the plan's ruling requires.
- No note for task 3 written: task 3 consumes nothing this task produces.

## Summary
did: /step on OpenCode now runs the root, configuration-gate and digest shell blocks itself, then makes the session load the step skill and read it through a table that maps each Claude Code idiom (Agent and model to the eight <role>-<tier> agents, CLAUDE_PROJECT_DIR, scripts, .nothrow(), .timeout(, Poll, async_launched, mcp__ names, allowed-tools, spawn-wait, measures) to OpenCode actions
found: SKILL.md already treats spawn-wait exit 1 as LOST and 3 as WAITING, so the table repeats those codes from spawn-wait.mjs; no plan context was missing
differs: none
open: none
safe: no guarded scope; no pinned values changed
