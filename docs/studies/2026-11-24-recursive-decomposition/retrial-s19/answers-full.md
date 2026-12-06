# Re-run answers, reference (full records)

Step agent-world:S19, batching and cache health. Range c15d63c..d60f571 (plan commit c15d63c, five task commits, fix wave d60f571), merged to main as e5aae29. Sources: the ledger `.superpowers/sdd/2026-11-24-batching-and-cache-health/` (written "ledger/" below), the item `.claude/backlog/items/S19-batching-and-cache-health.md` ("item"), the plan `docs/superpowers/plans/2026-11-24-batching-and-cache-health.md` ("plan"), the spec `docs/superpowers/specs/2026-11-24-batching-and-cache-health-design.md` ("spec"), and `git log --numstat c15d63c^..d60f571` ("git"). Written before any summary of agent-world:S19 existed.

Each answer ends with **Key facts**, the points an overview-based answer is judged on, each with the file it comes from.

## 1. What agent-world:S19 changes; world code or pipeline only

The planner, implementer, reviewer and saboteur each gained a `**Working in scripts.**` paragraph: batch reads into one script, fail loudly on refused or failed calls, keep big output out of context, and (for the three agents with a shell) never idle past the 5-minute prompt cache. `/step` gained a line telling the orchestrator to batch its own reads, and a rule that every fix round and re-review is a fresh spawn, never a resume. It is pipeline text only: five files under `.claude/agents/` and `.claude/skills/step/`, +30 lines before the fix wave; no frontmatter, hooks, settings, code, tests or world code changed, and no paid run.

Key facts:
- four agents get batch / fail loudly / big output out / no idle past the cache rules; `/step` batches its reads and spawns fix rounds fresh (plan **Goal**);
- text only, five files, no frontmatter, no code or tests (plan Global Constraints "Allowed diff" and "Text only, no cargo"; ledger/branch-review.md "Allowed diff" and Range line "5 files, +30 lines"; git: only `.claude/agents/*.md` and `.claude/skills/step/SKILL.md` after c15d63c).

## 2. Why the rules are inline, not in a shared file

Every `.md` in `.claude/agents/` is parsed by preflight as an agent (it needs `name`, `description`, `tools` and an `output-contract:` line); every `.md` in `.claude/rules/` must carry a `paths:` list and is loaded into main sessions by path; and a shared file anywhere else costs each agent an extra read turn, the very cost G1 removes. Inline also lets each agent's text name only the tools it has. The spec left the choice to the builder (§6).

Key facts:
- a file in `.claude/agents/` would be parsed as an agent; one in `.claude/rules/` needs `paths:` and loads into main sessions; elsewhere it costs an extra read turn (plan **Architecture**);
- inline lets each block name only that agent's tools (plan **Architecture**; plan Context "Tools per agent");
- the spec left it to the builder (spec §6 "Left to the builder").

## 3. What each agent's block makes it do; how the planner differs

All four: one JavaScript script per model turn; gather every read and search the next decision needs in one script, fanned out with `Promise.allSettled`, and come back only when a result changes the next step; check every inner result (a built-in tool resolves `{error}`, an MCP tool throws) before acting on it; keep large output out of context and return a preview or summary.
- **Planner:** has no `$` (no shell), so its block has no backgrounding or timeout rule; it searches with the fff tools or `Grep`/`Glob`, keeps large results in REPL variables and slices them, and names failed calls in what a script returns.
- **Implementer, reviewer, saboteur:** search with `tools.Grep`/`tools.Glob` (reviewer also graph tools), never `grep`/`rg`/`find` through `$`; check `exitCode` after `.nothrow()`; no pipe into `tail`/`head`; never write a shell script file and run it (so the paid-run hook sees every command); redirect test/build output to a file and return only counts and failing names; the no-idle rule (question 4).
- **Reviewer:** starts the plan's full check in its first script beside its other reads, and does not write a verdict before reading the check's exit code ("a check you did not see finish is not a check you ran").
- **Saboteur:** one mutant per script; a run it did not see finish neither kills nor keeps a mutant.

Key facts:
- batch in one script with `Promise.allSettled`; check every inner result; big output out (diffs of b67ebdb, 5655bb2, 89c2adb, 6df6878 in git; plan Tasks 1-4);
- planner has no shell and no backgrounding rule, and must not gain one (plan Review Focus; ledger/task-1-report.md concern; ledger/task-1-review.md);
- shell agents: no `grep`/`rg`/`find` via `$`, no pipe into `tail`/`head`, no shell script files (plan Review Focus "G2 holds"; `.claude/agents/implementer.md`);
- reviewer reads the check's result before a verdict; saboteur one mutant per script (`.claude/agents/reviewer.md`, `.claude/agents/saboteur.md`; plan Review Focus).

## 4. Long commands, finishing, passing; 200 s against the spec's 240 s

A script awaits at most about 4 minutes in total. A build or test that may take longer runs with its output redirected to a file, an exit marker appended, and `.timeout(200000)`. Past the timeout it moves to the background with `exitCode` null, which is never a pass: the command has ended only when the file's last line is `EXIT=<n>`, and only `EXIT=0` passes; the agent waits with `Poll` and re-reads the file. A command starts unawaited only when calls come back as `(dispatched #N)`. Before a status, commit, verdict or mutant count, the agent has read the exit code or the `EXIT=` line. After the fix wave the example wraps the command in a group, `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e')`, and says to join several commands with `&&`. 200 s (not the spec's 240 s) leaves room inside the "about 4 minutes in total" bound for the script's other calls; it is a planned value named in the plan's Review Focus.

Key facts:
- redirect + `EXIT=` marker + `.timeout(200000)`; null never a pass; only `EXIT=0` passes; `Poll` and re-read (`.claude/agents/implementer.md` "No idle past the cache"; plan Review Focus G4);
- unawaited only on `(dispatched #N)`; read the result before a status (plan Review Focus G4);
- spec G4 said 240 s and about 4.5 minutes (spec §2 G4); 200 s leaves room within the 4-minute bound, a planned value (plan Review Focus; ledger/branch-review.md "Spec coverage" and pinned_values_unplanned);
- the grouped form and the `&&` clause came from fix wave 1 (ledger/fix-wave-1-report.md change 1; git d60f571).

## 5. Task 5 in `/step`

Section 0 gained "Batch your own work as the agents do: one script gathers the reads and tool runs the next decision needs". Section 4 item 3 gained: every fix round and re-review is a fresh spawn, given the plan path, the task's brief path and the review's path (after the fix wave, plus item 2's inputs: task number, commit range, implementer's report, digest); never a resume. Why: a subagent idle more than 5 minutes has a cold cache, and resuming it re-writes its whole context (study means: 109k for implementers, 77k for reviewers) while a fresh spawn writes about 19k plus what it re-reads; and `/step` has no `SendMessage` anyway. Section 2.8's agent-world:S18 "always a fresh spawn" wording is unchanged.

Key facts:
- orchestrator batches its own reads (`.claude/skills/step/SKILL.md` section 0; git 0282fff);
- fix rounds and re-reviews are fresh spawns with plan, brief and review paths, never a resume (SKILL.md section 4 item 3; plan Task 5);
- cold-cache reason and no `SendMessage` in `allowed-tools` (SKILL.md section 4 item 3; plan Owner decisions; ledger/task-5-review.md);
- item 2's inputs were added by the fix wave (ledger/fix-wave-1-report.md change 4).

## 6. (OWNER) Owner decisions and the question still open

Decided, 2026-11-24: implement the batching and cache-health rules from the two studies ("Proceed with implementation based on what we have so far"); `/fewer-permission-prompts` approved and done separately (3a23c9f); no between-task prompt queue; auto mode already in use. Still the owner's: whether to add `SendMessage` to `/step`'s `allowed-tools` so a subagent can be resumed warm within 5 minutes. Spec §2 G5 reserves it ("an owner decision the plan must raise, not make"). The planner recommends no, for now: a fix round starts only after a full review, so the gap is rarely under 5 minutes, a cold resume re-writes far more than a fresh spawn, and a time-dependent branch is one more thing to get wrong; revisit after the section 5 measure. Non-blocking: every task's text says "always fresh".

Key facts:
- owner decision: implement from the two studies; permission prompts done separately (3a23c9f); no prompt queue; auto mode in use (item Decisions; plan Owner decisions);
- SendMessage for warm resumes is the owner's, reserved by spec G5 (item Open questions; spec §2 G5; plan Owner decisions);
- recommendation no for now, revisit after §5's measure, with the reasons (plan Owner decisions; item Open questions).

## 7. (OWNER) What failed, what the fix wave changed, and why

All five task reviews were clean, but the branch review asked for changes. Important 1: the `EXIT=` example `$(cmd + ' > <file> 2>&1; e=$?; ...')` gave a false pass for a compound command, in all three shell agents: the redirect and `$?` bind only to the last command, so a full check joined with `;` whose test run failed would end `EXIT=0` and be approved. Important 2: reviewer.md said its writes are limited to `.superpowers/sdd/` and enforced by a hook, yet told it to redirect output to the scratchpad. Minors carried in: the re-review input list (task 5's deferred minor) and the reviewer's unconditional "start the full check unawaited". Fix wave 1 (d60f571): the grouped example plus "join several commands with `&&` ... or run one call per command" in implementer, reviewer and saboteur, identical; reviewer.md's scope sentence now allows redirects to the scratchpad, falling back to the task's ledger directory, and implementer/saboteur got a ledger-directory fallback; the reviewer's unawaited start became conditional on `(dispatched #N)`; SKILL.md's re-review inputs gained item 2's inputs.

Key facts:
- branch review changes_requested: EXIT= false pass for chained commands in three agents (ledger/branch-review.md Important 1; ledger/progress.md Branch review line);
- reviewer write-scope contradiction (ledger/branch-review.md Important 2);
- fix: grouped command + `&&` clause in three files; reviewer scope with scratchpad and ledger fallback; conditional unawaited start; re-review inputs (ledger/fix-wave-1-report.md changes 1-4; git d60f571);
- shell-verified and scoped re-review clean (question 9) (ledger/fix-wave-1-review.md; ledger/progress.md).

## 8. (OWNER) Deferred, left as minor, or open after the merge

- agent-world:S19-D2 (open; left by agent-world:S32 on 2026-11-25): three deferred minors: an orphan wrap line in SKILL.md ("resume. A", left by the fix wave's rewrap); reviewer.md's "Big output" bullet has no no-scratchpad parenthetical and relies on its scope sentence; the global `cbm-code-discovery-gate` hook may refuse `tools.Grep`/`tools.Glob`, already covered by "check every inner result" (branch review: no change needed).
- agent-world:S19-D1 is still recorded open on the item, but its content (the re-review input list at SKILL.md:149-150) was fixed by fix wave 1's change 4.
- Open questions: `SendMessage` for warm resumes (owner); whether the rules are followed, measured on the next `/step` (spec §5), not yet recorded as evidence.

Key facts:
- agent-world:S19-D2 and its three minors, open, left by agent-world:S32 (item Deferred; ledger/progress.md "Deferred minors"; ledger/fix-wave-1-review.md minors);
- agent-world:S19-D1 recorded open but fixed by d60f571 (item Deferred agent-world:S19-D1; ledger/fix-wave-1-report.md change 4; ledger/progress.md Branch review line "re-review inputs");
- open: SendMessage (owner) and the §5 measure (item Open questions; spec §5).

## 9. How the build and the fix wave were checked

Each task and the fix wave ran the plan's full check: `node --test '.claude/tools/tests/*.test.mjs'` (413 pass, 0 fail), `backlog-check --check` (exit 0, "backlog: 23 items, no contradictions") and `preflight` (exit 0, "configuration matches the repo"); each reviewer reran it. The controller confirmed graph tool names against reviewer.md's frontmatter (task 3) and the test counts (task 4). Fix wave 1's item 1 was verified in a shell in a mkdtemp directory: `echo first && false && echo last` gives exit 1 and a file "first / EXIT=1"; `echo a && echo b` gives 0 and "a / b / EXIT=0"; the old form with `;` gave exit 0, the false pass. The scoped re-review repeated the shell check and was clean.

Key facts:
- full check of three commands; 413 pass, 0 fail throughout (plan Global Constraints; ledger/task-1..5-report.md; ledger/branch-review.md "Full check"; item Evidence);
- controller checks for tasks 3 and 4 (ledger/progress.md Tasks);
- shell verification of the fix with the two commands and the old-form contrast (ledger/fix-wave-1-report.md "Item 1 shell verification"; ledger/fix-wave-1-review.md).

## 10. How following the rules is measured, and when

Spec §5: after this step, the next `/step` (agent-world:S9's first child) is compared with the studies' baselines: actions per model turn per agent type (the batching study's appendix script) and cache re-writes after gaps (the cache study's scripts). It is recorded on agent-world:S19 as evidence, descriptive, with no threshold. Hooks that enforce the rules (approach 2) come later only if that measure shows the rules are ignored. The item's Evidence holds no such measure yet.

Key facts:
- next `/step` compared on actions per turn per agent and cache re-writes after gaps, descriptive, no threshold, recorded on agent-world:S19 (spec §5; item Open questions; plan **Spec** line);
- hooks are the fallback if the rules are ignored (spec §4 approach 2);
- not yet recorded (item Evidence has no measure line).
