# Branch review: F43 OpenCode adapter

Range d93a6f8..25f94fe, six commits (T1 951aa59, T2 6bf8987, T3 0241e15, T4 ea07387, T5 324ff15, T6 25f94fe). 23 files, +1092/-24.

## Check

I ran the plan's full check myself from the worktree root: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-07-opencode-adapter.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`. Result: core 383 pass and 0 fail, tools 1542 pass and 0 fail, so 1925 in all. That matches T6's record. Last line EXIT=0.

`preflight.mjs --quiet` stays outside the check. It prints the same seven findings in the worktree and on main (exit 1 in both; F39-D2), so the branch adds none.

## Cross-task consistency

- **T1 fragments into T4 generator.** I ran `openCodeFiles` in memory with the default paths. It returned 10 files and no errors. Each of the 8 agents has exactly one `opencode` fragment, no splitPrompt errors and no `harnessSyntaxHits`, which is the contract's last checklist line. `.claude/adapters/` holds no `harness:claude-code` marker. The planner-opus frontmatter matches the Review Focus: `edit *` deny, then the plans and ledger directories in plain and `.worktrees/*/` form, then bash deny and subagent deny.
- **T2 command and T3 plugin into the generator.** The generator copies both byte for byte (`SOURCES` → `OUT`). The plugin runs `session-digest.sh`, which finds its tools from `BASH_SOURCE`, not `CLAUDE_PROJECT_DIR`. So the digest path works without that variable. `readRow(payload, now)` and `logPath(projectDir)` match the plugin's calls. The manifest ships `tools/` and `hooks/session-digest.sh`, so an installed project has both files the plugin loads.
- **The command's claims, checked against the code.** `preflight.mjs --exit-zero` and `backlog-check.mjs --summary` exist. The spawn-wait exit codes in the table (0 done, 1 lost, 2 usage, 3 waiting) match lib/spawn-wait.mjs:22-28 and spawn-wait.mjs:53.
- **T4 generator into T5 install.** `generatedFiles` passes the generator's paths through `allowed`. `isGenerated` admits only `.opencode/{agents,commands,plugins}/`. The lock records `harness` and `models`, and sync regenerates from them.
- **T6 docs against the code.** The install flags in README and CLAUDE.md match USAGE. The default models in the quickstart match `DEFAULT_MODELS`. The C2, C3, C4, C5 and C7 OpenCode lines match the permissions, the plugin and the command's `!` blocks. The Measures exit codes 2 and 1 (F42-D1) match close-measures and step-measures. The README anchor `#2b-or-run-the-step-in-opencode` resolves.
- **Constraints.** No forbidden path is edited: agents, SKILL.md, hooks, read-log.mjs, harness-fragment.mjs, core and backlog items are all untouched. Three existing test files were edited, and each is named by its task: harness-fragment.test.mjs (T4, F42-D2), install-lib.test.mjs (T5, cases added) and harness-contract-text.test.mjs (T6, one test). The plugin uses Node built-ins only and has no casts. The plan has no `### Rule trace`, so findings carry only the `check:` tag.
- **Done-when.** The mechanical clauses are built. The live-run clause moved to F38 by the owner's ruling (b), which is recorded in F43's Decisions in .claude/backlog/items/F43-opencode-adapter.md. README "Try it" names OpenCode.

## Reviewed summaries: found and open lines

- **T1 found** (the Context excerpts were shortened; the full fragments were read from the agents): resolved. The fragments carry each duty, checked by opencode-fragments-text.test.mjs. The excerpt said it was shortened, and the agent files were a Task 1 input.
- **T2 found** (spawn-wait codes): resolved. The table in .claude/adapters/opencode/commands/step.md gives the codes, and they match lib/spawn-wait.mjs.
- **T3 found:** nothing to judge.
- **T4 found** (the mcp sample was changed; the report was lost): resolved. The sample is fixed in .claude/tools/tests/harness-fragment.test.mjs. The lost report is in progress.md `## History` and task-4-report.md.
- **T5 found** (shared reviewer text names .superpowers/sdd): resolved. reviewer.md:27 says "paths.json key `ledger`; default .superpowers/sdd", so the text defers to the file, and the generated permissions read the file.
- **T5 found** (git stderr noise on a generator error): no deferral names it, so it is carried below as a minor.
- **T6 found:** resolved. The exit codes are in the docs/harness-contract.md Measures line. The plugin-args assumption is in docs/opencode-trial.md. The preflight findings are deferred to F39-D2, which the plan's Deferred records list.
- **Open lines:** every task says "none". The live run is deferred to F38 by the F43 Decisions ruling.

## Findings

critical: none

important: none

minor:
- .claude/adapters/opencode/plugins/pipeline.js header comment (row 9) says `ctx.location.directory` is the source, with `ctx.directory` and `ctx.worktree` as fallbacks. The code tries `ctx.directory` first, then `ctx.location?.directory`, then `ctx.worktree`. Make the comment and the code agree, so the trial knows which field was tried first. — check: soft
- docs/quickstart.md section 2b shows `--model opus=<provider/model>` as the command to run. Pasted into a shell, `<` is a redirection. This is carried from T6. — check: soft
- On a generator error, install lets git's own "does not exist" stderr through beside the path it names (lib/install.mjs readAt with default stdio). No deferral names it. Carried from T5's found line. — check: soft
- Install edge cases carried from T5's review:
  - `sync --model <tier>=…` replaces the whole locked `models` map instead of merging.
  - install.mjs:63 `harness || oldLock?.harness` has a dead disjunct.
  - The old generation's file list comes from the running generator, so a role a later installer drops would leave its file orphaned.
  No fixture triggers any of these today. — check: soft

pinned_values_unplanned: none. No golden hash or pinned constant changed. `DEFAULT_MODELS` and the OpenCode init line are planned (Owner decisions, the T5 brief).

full check: EXIT=0
amend: none
range: d93a6f8..25f94fe
verdict: approved
fault: —
why: full check EXIT=0 (1925 pass); fragments, command and plugin flow through the generator and install as the docs say, with only minor polish left

## Summary
did: install.mjs init|sync --harness opencode [--model <tier>=<provider/model>] generates, from the shipped files at the source commit, 8 OpenCode agents (role x tier, frontmatter with ordered edit/bash/subagent permissions resolved from .claude/paths.json, the claude-code fragment swapped for the harness:opencode one), the /step command (root, gate and digest blocks plus a Claude Code to OpenCode translation table over the step skill) and the plugin (read log through read-log.mjs, backlog digest once per session); all are tracked in the lock and regenerated or removed on sync; the contract, README, quickstart (section 2b), CLAUDE.md and a trial-log template name OpenCode
found: the plugin's live behaviour (hook names, ctx fields, output mutation), the permission glob matching and whether a subagent call blocks are all unverified OpenCode assumptions, each listed in docs/opencode-trial.md; the Done-when live-run clause moved to F38 (F43 Decisions)
differs: the README and CLAUDE.md install sentences now say install writes outside .claude/ only with --harness; trial header adds a Pipeline commit field; otherwise none
open: the live OpenCode quickstart run and the trial log are F38's (F43 Decisions); minor polish only (plugin comment order, quickstart placeholder in a text fence, install edge cases)
safe: no guarded scope; no pinned values changed; install may now write only .opencode/{agents,commands,plugins}/ outside .claude/, isProtected unchanged; framework.json include gains adapters/
