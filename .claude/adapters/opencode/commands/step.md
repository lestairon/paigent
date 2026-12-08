---
description: Take one backlog step from premise to a merge on main through planner, implementer, reviewer and saboteur agents (OpenCode entry over the step skill).
---

Run /step for: $ARGUMENTS

Project root (stands in for `${CLAUDE_PROJECT_DIR}`; every tool path below is relative to it):

!`git rev-parse --show-toplevel`

Configuration gate. Empty output means clean; a `- ✗` line stops the command as SKILL.md §0 says:

!`node .claude/tools/preflight.mjs --quiet --exit-zero`

Backlog digest (the fallback for a harness with no session-start hook):

!`node .claude/tools/backlog-check.mjs --summary`

Load the `step` skill and follow it, reading it through this table. The skill is written for Claude Code; where it names an idiom in the left column, do what the right column says.

| Claude Code idiom in the skill | On OpenCode |
| --- | --- |
| `Agent` tool spawn | Call the subagent tool with the agent named `<role>-<tier>` and the same prompt. The roles are planner, implementer, reviewer and saboteur. The agents are `planner-opus`, `planner-sonnet`, `implementer-opus`, `implementer-sonnet`, `reviewer-opus`, `reviewer-sonnet`, `saboteur-opus` and `saboteur-sonnet`. A tier with no agent here (`fable`) is not available: tell the owner and ask. |
| `model` passed on a spawn | The tier is part of the agent name: `model: opus` for the reviewer means `reviewer-opus`. Keep the skill's table of which tier each spawn takes. |
| `${CLAUDE_PROJECT_DIR}` | The output of the project-root line above. Run each tool as `node .claude/tools/<tool>` from that root. |
| One script that gathers reads and runs commands, with `.nothrow()` | One shell tool call per command, with the parallel calls of one decision in one message. Read each exit code yourself: a non-zero exit is a result to act on, not a reason to stop. |
| `.timeout(` on a long command | Give the shell tool a timeout. For a command that may outlive it, redirect its output to a file, append `EXIT=<n>`, and read the file's last line later; only `EXIT=0` passes. |
| `Poll` | There is no `Poll`. When the skill says to wait, make the next tool call; a spawn returns its result when it ends. |
| `async_launched` result of a spawn | Not produced. The subagent call returns when the agent has ended. Then run `spawn-wait.mjs` once with the same `--marker`, `--report` and `--since` as the skill gives: it returns at once when the marker exists. Whether a subagent call returns before the agent ends is unverified on OpenCode, so never assume the call is non-blocking. |
| `mcp__<server>__<tool>` | `<server>_<tool>`, for example `codebase-memory-mcp_index_status`. |
| `allowed-tools` | Not read. OpenCode asks through its permission prompts; approve the tool runs the skill names. |
| `spawn-wait.mjs` | Run it as the skill says, with `node .claude/tools/spawn-wait.mjs`, one shell call, and read its exit code (0 done, 1 lost, 2 usage error, 3 still waiting) as the skill describes. |
| `close-measures.mjs` and `step-measures.mjs` | Run them as the skill says. They read Claude Code session transcripts; when they find none they exit non-zero, and the skill records that as `not recorded`, never as zeros. |

The skill's own `!` gate line and its `allowed-tools` do not run on OpenCode, because OpenCode reads the skill as plain text. That is why this command runs the gate and the digest itself, above, and why the skill's section 0 is already done when you start: act on the gate's output as §0 says, then go on with its graph check and the rest.
