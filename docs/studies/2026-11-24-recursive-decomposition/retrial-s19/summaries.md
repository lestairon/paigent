# Re-run summaries: S19 batching and cache health (S31 Task 10, §10.1)

Written after `questions.md` and `answers-full.md` were committed (b1e4519).

**Exposure, disclosed.** The writer read S19's task reviews, `fix-wave-1-review.md` and `branch-review.md` before writing these blocks, to write the questions and references (Step 1). The task blocks were then written from each task's `task-<n>-report.md` and nothing review-derived; because the S19 reports only say "inserted the block", each `did:` line describes the text that task's own commit inserted (its diff), as the writer rule for text-only tasks requires. The after-fix blocks come from `fix-wave-1-report.md` and the fix diff d60f571. The step block comes from the task blocks and `branch-review.md`, plus the two carried minors of `fix-wave-1-review.md` that `progress.md` records as deferred.

## Which tasks fix wave 1 touched (Task 6's shared-file rule)

From `git log --numstat c15d63c^..d60f571` and the ranges in `progress.md` (c15d63c is the plan commit, outside every task):

| file d60f571 changed | task whose own commits changed it |
|---|---|
| `.claude/agents/implementer.md` | T2 (5655bb2) |
| `.claude/agents/reviewer.md` | T3 (89c2adb) |
| `.claude/agents/saboteur.md` | T4 (6df6878) |
| `.claude/skills/step/SKILL.md` | T5 (0282fff) |

Touched tasks: T2, T3, T4, T5. Not touched: T1 (`.claude/agents/planner.md`, unchanged by d60f571). Files no task changed: none, so nothing counts under the step alone.

Each `after fix wave 1` block is the one that goes last: it replaces the task's block in the view (§5.11) and states the task's end state.

### S19/T1
did: the planner now works one script per turn: it gathers every graph query, search and read a decision needs in one script with Promise.allSettled, searches with the fff tools or Grep/Glob, checks every inner result (naming each failed call; empty means "no match" only after ruling out an error or refusal), keeps large results in REPL variables and pastes into the plan only the excerpts it relied on
found: the block mentions `$` only to say the planner has no shell, and has no Poll or timeout rule; the brief displayed &lt; where the file has the plain character; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, planner.md body; no economy or saboteur scope; pinned values: none

### S19/T2
did: the implementer gathers in one script what Context does not carry, searches only with Grep/Glob (never grep, rg or find through `$`), checks every result and exitCode, pipes nothing into tail or head and writes no shell script files; it redirects test and build output to a scratchpad file and returns only exit code, counts and failing names; long runs get an EXIT= marker and a 200 s timeout, a null exitCode is never a pass, it waits with Poll until the file ends EXIT=<n>, and it reads the exit code before any status or commit
found: the block occurs once and names no fff or graph tool; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, implementer.md body; no economy or saboteur scope; pinned values: none

### S19/T2 after fix wave 1
did: as in S19/T2, and now the long-run example wraps the command in a group, `{ cmd; } > file 2>&1; e=$?; echo EXIT=$e >> file`, so the file and the exit code cover every command; several commands are joined with && (a ; hides an earlier failure) or run one call each; with no scratchpad named, output goes to the plan's ledger directory
found: shell-verified in a temp dir: "echo first && false && echo last" gives exit 1 and a file ending EXIT=1, "echo a && echo b" gives 0 and EXIT=0, and the old form with ; gave exit 0 (the false pass removed); the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### S19/T3
did: the reviewer starts the plan's full check unawaited in its first script, beside the diff, stat, implementer's report, task text and graph queries; it searches with Grep, Glob or the graph tools (never grep, rg or find through `$`), checks every result, redirects the check's output to a scratchpad file, runs long commands with an EXIT= marker and a 200 s timeout, and writes no verdict before reading the check's exit code ("a check you did not see finish is not a check you ran")
found: the block was extracted programmatically from the brief and occurs once with blank lines around it; no fff tool named; frontmatter unchanged; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, reviewer.md body; no economy or saboteur scope; pinned values not stated in the report

### S19/T3 after fix wave 1
did: as in S19/T3, except the reviewer starts the full check unawaited only when calls come back as (dispatched #N) and otherwise awaits it with the timeout; the long-run example groups the command and says to join commands with && or run one call each; its file writes stay limited to .superpowers/sdd/ (a hook enforces Write and Edit) except command output redirected into its scratchpad, or into the task's ledger directory when no scratchpad is named
found: the same shell verification as S19/T2 after fix wave 1; the example string is identical in implementer, reviewer and saboteur; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item S19-D2): reviewer.md's "Big output stays out" bullet has no no-scratchpad fallback of its own and relies on the scope sentence
safe: text only, no frontmatter or tests; the write-scope sentence now names the scratchpad exception while the hook is unchanged; pinned values: none

### S19/T4
did: the saboteur gathers in one script what each mutant needs that Context does not carry, applies a mutant and starts the run that should catch it in the same script, runs one mutant per script, redirects each run's output to a scratchpad file, uses an EXIT= marker and a 200 s timeout, and counts a mutant killed or survived only after reading its run's exit code or EXIT= line
found: the brief showed &lt; &gt; &amp; as display escapes and the file holds the plain characters; the report confirms the test run by exit 0 without a separate fail count; backlog-check and preflight exit 0
differs: none
open: none
safe: text only, saboteur.md body; saboteur working rules changed, not its scope; pinned values not stated in the report

### S19/T4 after fix wave 1
did: as in S19/T4, and the long-run example groups the command so the file and exit code cover every command, joined with && or run one call each; with no scratchpad named, each run's output goes to the plan's ledger directory
found: the same shell verification as S19/T2 after fix wave 1; the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; saboteur working rules changed, not its scope; pinned values: none

### S19/T5
did: /step's orchestrator batches its own work in one script per decision, and spawns every fix round and re-review fresh with the plan path, the task's brief path and the review's path, never a resume, because a subagent idle over 5 minutes has a cold cache and /step has no SendMessage
found: 7 lines added to SKILL.md; frontmatter and section 2.8 untouched; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: the task review's minor is deferred: the fresh re-review input list at SKILL.md:149-150 gives only the plan, brief and review paths and should add "plus item 2's inputs" (fixed later by fix wave 1, change 4)
safe: text only, SKILL.md body; no economy or saboteur scope; pinned values not stated in the report

### S19/T5 after fix wave 1
did: as in S19/T5, and a fresh fix-round or re-review spawn now also gets item 2's inputs: task number, commit range, implementer's report and digest
found: the re-review input list at SKILL.md item 3 gained the clause; frontmatter unchanged; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item S19-D2): the rewrap leaves a short orphan line ("resume. A") in SKILL.md item 3
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### S19
did: the planner, implementer, reviewer and saboteur now batch their reads into one script, fail loudly on any refused or failed call, keep big output in files or variables, and (the three with a shell) run long commands with a grouped EXIT= marker and 200 s timeout, reading the result before a status, verdict or mutant count; /step batches its own reads and spawns every fix round and re-review fresh with item 2's inputs
found: the branch review found the first EXIT= example gave a false pass for commands joined with ; (exit 0 after a failed test run) and that reviewer.md's write scope contradicted the scratchpad redirect; fix wave 1 fixed both and two minors, shell-verified, scoped re-review clean; the global code-discovery hook may refuse Grep/Glob, covered by "check every inner result"
differs: none
open: owner question on adding SendMessage to /step for warm resumes (spec §2 G5; planner recommends no); spec §5's measure on the next /step is not yet recorded; deferred minors: an orphan wrap line in SKILL.md, and reviewer.md's big-output bullet relies on its scope sentence for the no-scratchpad case
safe: text only in four agent files and SKILL.md; no frontmatter, hooks, settings, code or tests; the paid-run gate sees every command (no shell script files); the 200 s timeout is a planned value; pinned_values_unplanned none

## Reviewed

### S19/T1
did: the planner now works one script per turn: it gathers every graph query, search and read a decision needs in one script with Promise.allSettled, searches with the fff tools or Grep/Glob, checks every inner result (naming each failed call; empty means "no match" only after ruling out an error or refusal), keeps large results in REPL variables and pastes into the plan only the excerpts it relied on
found: the block mentions `$` only to say the planner has no shell, and has no Poll or timeout rule; the brief displayed &lt; where the file has the plain character; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, planner.md body; no economy or saboteur scope; pinned values: none

### S19/T2
did: the implementer gathers in one script what Context does not carry, searches only with Grep/Glob (never grep, rg or find through `$`), checks every result and exitCode, pipes nothing into tail or head and writes no shell script files; it redirects test and build output to a scratchpad file and returns only exit code, counts and failing names; long runs get an EXIT= marker and a 200 s timeout, a null exitCode is never a pass, it waits with Poll until the file ends EXIT=<n>, and it reads the exit code before any status or commit
found: the block occurs once and names no fff or graph tool; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, implementer.md body; no economy or saboteur scope; pinned values: none

### S19/T2 after fix wave 1
did: as in S19/T2, and now the long-run example wraps the command in a group, `{ cmd; } > file 2>&1; e=$?; echo EXIT=$e >> file`, so the file and the exit code cover every command; several commands are joined with && (a ; hides an earlier failure) or run one call each; with no scratchpad named, output goes to the plan's ledger directory
found: shell-verified in a temp dir: "echo first && false && echo last" gives exit 1 and a file ending EXIT=1, "echo a && echo b" gives 0 and EXIT=0, and the old form with ; gave exit 0 (the false pass removed); the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### S19/T3
did: the reviewer starts the plan's full check unawaited in its first script, beside the diff, stat, implementer's report, task text and graph queries; it searches with Grep, Glob or the graph tools (never grep, rg or find through `$`), checks every result, redirects the check's output to a scratchpad file, runs long commands with an EXIT= marker and a 200 s timeout, and writes no verdict before reading the check's exit code ("a check you did not see finish is not a check you ran")
found: the block was extracted programmatically from the brief and occurs once with blank lines around it; no fff tool named; frontmatter unchanged; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, reviewer.md body; no economy or saboteur scope; pinned values not stated in the report

### S19/T3 after fix wave 1
did: as in S19/T3, except the reviewer starts the full check unawaited only when calls come back as (dispatched #N) and otherwise awaits it with the timeout; the long-run example groups the command and says to join commands with && or run one call each; its file writes stay limited to .superpowers/sdd/ (a hook enforces Write and Edit) except command output redirected into its scratchpad, or into the task's ledger directory when no scratchpad is named
found: the same shell verification as S19/T2 after fix wave 1; the example string is identical in implementer, reviewer and saboteur; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item S19-D2): reviewer.md's "Big output stays out" bullet has no no-scratchpad fallback of its own and relies on the scope sentence
safe: text only, no frontmatter or tests; the write-scope sentence now names the scratchpad exception while the hook is unchanged; pinned values: none

### S19/T4
did: the saboteur gathers in one script what each mutant needs that Context does not carry, applies a mutant and starts the run that should catch it in the same script, runs one mutant per script, redirects each run's output to a scratchpad file, uses an EXIT= marker and a 200 s timeout, and counts a mutant killed or survived only after reading its run's exit code or EXIT= line
found: the brief showed &lt; &gt; &amp; as display escapes and the file holds the plain characters; the report confirms the test run by exit 0 without a separate fail count; backlog-check and preflight exit 0
differs: none
open: none
safe: text only, saboteur.md body; saboteur working rules changed, not its scope; pinned values not stated in the report

### S19/T4 after fix wave 1
did: as in S19/T4, and the long-run example groups the command so the file and exit code cover every command, joined with && or run one call each; with no scratchpad named, each run's output goes to the plan's ledger directory
found: the same shell verification as S19/T2 after fix wave 1; the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; saboteur working rules changed, not its scope; pinned values: none

### S19/T5
did: /step's orchestrator batches its own work in one script per decision, and spawns every fix round and re-review fresh with the plan path, the task's brief path and the review's path, never a resume, because a subagent idle over 5 minutes has a cold cache and /step has no SendMessage
found: 7 lines added to SKILL.md; frontmatter and section 2.8 untouched; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: the task review's minor is deferred: the fresh re-review input list at SKILL.md:149-150 gives only the plan, brief and review paths and should add "plus item 2's inputs" (fixed later by fix wave 1, change 4)
safe: text only, SKILL.md body; no economy or saboteur scope; pinned values not stated in the report

### S19/T5 after fix wave 1
did: as in S19/T5, and a fresh fix-round or re-review spawn now also gets item 2's inputs: task number, commit range, implementer's report and digest
found: the re-review input list at SKILL.md item 3 gained the clause; frontmatter unchanged; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item S19-D2): the rewrap leaves a short orphan line ("resume. A") in SKILL.md item 3
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### S19
did: the planner, implementer, reviewer and saboteur now batch their reads into one script, fail loudly on any refused or failed call, keep big output in files or variables, and (the three with a shell) run long commands with a grouped EXIT= marker and 200 s timeout, reading the result before a status, verdict or mutant count; /step batches its own reads and spawns every fix round and re-review fresh with item 2's inputs
found: the branch review found the first EXIT= example gave a false pass for commands joined with ; (exit 0 after a failed test run) and that reviewer.md's write scope contradicted the scratchpad redirect; fix wave 1 fixed both and two minors, shell-verified, scoped re-review clean; the global code-discovery hook may refuse Grep/Glob, covered by "check every inner result"
differs: none
open: owner question on adding SendMessage to /step for warm resumes (spec §2 G5; planner recommends no); spec §5's measure on the next /step is not yet recorded; deferred minors: an orphan wrap line in SKILL.md, and reviewer.md's big-output bullet relies on its scope sentence for the no-scratchpad case
safe: text only in four agent files and SKILL.md; no frontmatter, hooks, settings, code or tests; the paid-run gate sees every command (no shell script files); the 200 s timeout is a planned value; pinned_values_unplanned none
