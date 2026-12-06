# Re-run summaries: agent-world:S19 batching and cache health (agent-world:S31 Task 10, §10.1)

Written after `questions.md` and `answers-full.md` were committed (b1e4519).

**Exposure, disclosed.** The writer read agent-world:S19's task reviews, `fix-wave-1-review.md` and `branch-review.md` before writing these blocks, to write the questions and references (Step 1). The task blocks were then written from each task's `task-<n>-report.md` and nothing review-derived; because the agent-world:S19 reports only say "inserted the block", each `did:` line describes the text that task's own commit inserted (its diff), as the writer rule for text-only tasks requires. The after-fix blocks come from `fix-wave-1-report.md` and the fix diff d60f571. The step block comes from the task blocks and `branch-review.md`, plus the two carried minors of `fix-wave-1-review.md` that `progress.md` records as deferred.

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

### agent-world:S19/T1
did: the planner now works one script per turn: it gathers every graph query, search and read a decision needs in one script with Promise.allSettled, searches with the fff tools or Grep/Glob, checks every inner result (naming each failed call; empty means "no match" only after ruling out an error or refusal), keeps large results in REPL variables and pastes into the plan only the excerpts it relied on
found: the block mentions `$` only to say the planner has no shell, and has no Poll or timeout rule; the brief displayed &lt; where the file has the plain character; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, planner.md body; no economy or saboteur scope; pinned values: none

### agent-world:S19/T2
did: the implementer gathers in one script what Context does not carry, searches only with Grep/Glob (never grep, rg or find through `$`), checks every result and exitCode, pipes nothing into tail or head and writes no shell script files; it redirects test and build output to a scratchpad file and returns only exit code, counts and failing names; long runs get an EXIT= marker and a 200 s timeout, a null exitCode is never a pass, it waits with Poll until the file ends EXIT=<n>, and it reads the exit code before any status or commit
found: the block occurs once and names no fff or graph tool; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, implementer.md body; no economy or saboteur scope; pinned values: none

### agent-world:S19/T2 after fix wave 1
did: as in agent-world:S19/T2, and now the long-run example wraps the command in a group, `{ cmd; } > file 2>&1; e=$?; echo EXIT=$e >> file`, so the file and the exit code cover every command; several commands are joined with && (a ; hides an earlier failure) or run one call each; with no scratchpad named, output goes to the plan's ledger directory
found: shell-verified in a temp dir: "echo first && false && echo last" gives exit 1 and a file ending EXIT=1, "echo a && echo b" gives 0 and EXIT=0, and the old form with ; gave exit 0 (the false pass removed); the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### agent-world:S19/T3
did: the reviewer starts the plan's full check unawaited in its first script, beside the diff, stat, implementer's report, task text and graph queries; it searches with Grep, Glob or the graph tools (never grep, rg or find through `$`), checks every result, redirects the check's output to a scratchpad file, runs long commands with an EXIT= marker and a 200 s timeout, and writes no verdict before reading the check's exit code ("a check you did not see finish is not a check you ran")
found: the block was extracted programmatically from the brief and occurs once with blank lines around it; no fff tool named; frontmatter unchanged; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, reviewer.md body; no economy or saboteur scope; pinned values not stated in the report

### agent-world:S19/T3 after fix wave 1
did: as in agent-world:S19/T3, except the reviewer starts the full check unawaited only when calls come back as (dispatched #N) and otherwise awaits it with the timeout; the long-run example groups the command and says to join commands with && or run one call each; its file writes stay limited to .superpowers/sdd/ (a hook enforces Write and Edit) except command output redirected into its scratchpad, or into the task's ledger directory when no scratchpad is named
found: the same shell verification as agent-world:S19/T2 after fix wave 1; the example string is identical in implementer, reviewer and saboteur; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item agent-world:S19-D2): reviewer.md's "Big output stays out" bullet has no no-scratchpad fallback of its own and relies on the scope sentence
safe: text only, no frontmatter or tests; the write-scope sentence now names the scratchpad exception while the hook is unchanged; pinned values: none

### agent-world:S19/T4
did: the saboteur gathers in one script what each mutant needs that Context does not carry, applies a mutant and starts the run that should catch it in the same script, runs one mutant per script, redirects each run's output to a scratchpad file, uses an EXIT= marker and a 200 s timeout, and counts a mutant killed or survived only after reading its run's exit code or EXIT= line
found: the brief showed &lt; &gt; &amp; as display escapes and the file holds the plain characters; the report confirms the test run by exit 0 without a separate fail count; backlog-check and preflight exit 0
differs: none
open: none
safe: text only, saboteur.md body; saboteur working rules changed, not its scope; pinned values not stated in the report

### agent-world:S19/T4 after fix wave 1
did: as in agent-world:S19/T4, and the long-run example groups the command so the file and exit code cover every command, joined with && or run one call each; with no scratchpad named, each run's output goes to the plan's ledger directory
found: the same shell verification as agent-world:S19/T2 after fix wave 1; the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; saboteur working rules changed, not its scope; pinned values: none

### agent-world:S19/T5
did: /step's orchestrator batches its own work in one script per decision, and spawns every fix round and re-review fresh with the plan path, the task's brief path and the review's path, never a resume, because a subagent idle over 5 minutes has a cold cache and /step has no SendMessage
found: 7 lines added to SKILL.md; frontmatter and section 2.8 untouched; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: the task review's minor is deferred: the fresh re-review input list at SKILL.md:149-150 gives only the plan, brief and review paths and should add "plus item 2's inputs" (fixed later by fix wave 1, change 4)
safe: text only, SKILL.md body; no economy or saboteur scope; pinned values not stated in the report

### agent-world:S19/T5 after fix wave 1
did: as in agent-world:S19/T5, and a fresh fix-round or re-review spawn now also gets item 2's inputs: task number, commit range, implementer's report and digest
found: the re-review input list at SKILL.md item 3 gained the clause; frontmatter unchanged; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item agent-world:S19-D2): the rewrap leaves a short orphan line ("resume. A") in SKILL.md item 3
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### agent-world:S19
did: the planner, implementer, reviewer and saboteur now batch their reads into one script, fail loudly on any refused or failed call, keep big output in files or variables, and (the three with a shell) run long commands with a grouped EXIT= marker and 200 s timeout, reading the result before a status, verdict or mutant count; /step batches its own reads and spawns every fix round and re-review fresh with item 2's inputs
found: the branch review found the first EXIT= example gave a false pass for commands joined with ; (exit 0 after a failed test run) and that reviewer.md's write scope contradicted the scratchpad redirect; fix wave 1 fixed both and two minors, shell-verified, scoped re-review clean; the global code-discovery hook may refuse Grep/Glob, covered by "check every inner result"
differs: none
open: owner question on adding SendMessage to /step for warm resumes (spec §2 G5; planner recommends no); spec §5's measure on the next /step is not yet recorded; deferred minors: an orphan wrap line in SKILL.md, and reviewer.md's big-output bullet relies on its scope sentence for the no-scratchpad case
safe: text only in four agent files and SKILL.md; no frontmatter, hooks, settings, code or tests; the paid-run gate sees every command (no shell script files); the 200 s timeout is a planned value; pinned_values_unplanned none

## Reviewed

### agent-world:S19/T1
did: the planner now works one script per turn: it gathers every graph query, search and read a decision needs in one script with Promise.allSettled, searches with the fff tools or Grep/Glob, checks every inner result (naming each failed call; empty means "no match" only after ruling out an error or refusal), keeps large results in REPL variables and pastes into the plan only the excerpts it relied on
found: the block mentions `$` only to say the planner has no shell, and has no Poll or timeout rule; the brief displayed &lt; where the file has the plain character; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, planner.md body; no economy or saboteur scope; pinned values: none

### agent-world:S19/T2
did: the implementer gathers in one script what Context does not carry, searches only with Grep/Glob (never grep, rg or find through `$`), checks every result and exitCode, pipes nothing into tail or head and writes no shell script files; it redirects test and build output to a scratchpad file and returns only exit code, counts and failing names; long runs get an EXIT= marker and a 200 s timeout, a null exitCode is never a pass, it waits with Poll until the file ends EXIT=<n>, and it reads the exit code before any status or commit
found: the block occurs once and names no fff or graph tool; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, implementer.md body; no economy or saboteur scope; pinned values: none

### agent-world:S19/T2 after fix wave 1
did: as in agent-world:S19/T2, and now the long-run example wraps the command in a group, `{ cmd; } > file 2>&1; e=$?; echo EXIT=$e >> file`, so the file and the exit code cover every command; several commands are joined with && (a ; hides an earlier failure) or run one call each; with no scratchpad named, output goes to the plan's ledger directory
found: shell-verified in a temp dir: "echo first && false && echo last" gives exit 1 and a file ending EXIT=1, "echo a && echo b" gives 0 and EXIT=0, and the old form with ; gave exit 0 (the false pass removed); the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### agent-world:S19/T3
did: the reviewer starts the plan's full check unawaited in its first script, beside the diff, stat, implementer's report, task text and graph queries; it searches with Grep, Glob or the graph tools (never grep, rg or find through `$`), checks every result, redirects the check's output to a scratchpad file, runs long commands with an EXIT= marker and a 200 s timeout, and writes no verdict before reading the check's exit code ("a check you did not see finish is not a check you ran")
found: the block was extracted programmatically from the brief and occurs once with blank lines around it; no fff tool named; frontmatter unchanged; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, reviewer.md body; no economy or saboteur scope; pinned values not stated in the report

### agent-world:S19/T3 after fix wave 1
did: as in agent-world:S19/T3, except the reviewer starts the full check unawaited only when calls come back as (dispatched #N) and otherwise awaits it with the timeout; the long-run example groups the command and says to join commands with && or run one call each; its file writes stay limited to .superpowers/sdd/ (a hook enforces Write and Edit) except command output redirected into its scratchpad, or into the task's ledger directory when no scratchpad is named
found: the same shell verification as agent-world:S19/T2 after fix wave 1; the example string is identical in implementer, reviewer and saboteur; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item agent-world:S19-D2): reviewer.md's "Big output stays out" bullet has no no-scratchpad fallback of its own and relies on the scope sentence
safe: text only, no frontmatter or tests; the write-scope sentence now names the scratchpad exception while the hook is unchanged; pinned values: none

### agent-world:S19/T4
did: the saboteur gathers in one script what each mutant needs that Context does not carry, applies a mutant and starts the run that should catch it in the same script, runs one mutant per script, redirects each run's output to a scratchpad file, uses an EXIT= marker and a 200 s timeout, and counts a mutant killed or survived only after reading its run's exit code or EXIT= line
found: the brief showed &lt; &gt; &amp; as display escapes and the file holds the plain characters; the report confirms the test run by exit 0 without a separate fail count; backlog-check and preflight exit 0
differs: none
open: none
safe: text only, saboteur.md body; saboteur working rules changed, not its scope; pinned values not stated in the report

### agent-world:S19/T4 after fix wave 1
did: as in agent-world:S19/T4, and the long-run example groups the command so the file and exit code cover every command, joined with && or run one call each; with no scratchpad named, each run's output goes to the plan's ledger directory
found: the same shell verification as agent-world:S19/T2 after fix wave 1; the bullet now carries two adjacent parentheticals; full check 413 pass 0 fail
differs: none
open: none
safe: text only, no frontmatter or tests; saboteur working rules changed, not its scope; pinned values: none

### agent-world:S19/T5
did: /step's orchestrator batches its own work in one script per decision, and spawns every fix round and re-review fresh with the plan path, the task's brief path and the review's path, never a resume, because a subagent idle over 5 minutes has a cold cache and /step has no SendMessage
found: 7 lines added to SKILL.md; frontmatter and section 2.8 untouched; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: the task review's minor is deferred: the fresh re-review input list at SKILL.md:149-150 gives only the plan, brief and review paths and should add "plus item 2's inputs" (fixed later by fix wave 1, change 4)
safe: text only, SKILL.md body; no economy or saboteur scope; pinned values not stated in the report

### agent-world:S19/T5 after fix wave 1
did: as in agent-world:S19/T5, and a fresh fix-round or re-review spawn now also gets item 2's inputs: task number, commit range, implementer's report and digest
found: the re-review input list at SKILL.md item 3 gained the clause; frontmatter unchanged; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item agent-world:S19-D2): the rewrap leaves a short orphan line ("resume. A") in SKILL.md item 3
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none

### agent-world:S19
did: the planner, implementer, reviewer and saboteur now batch their reads into one script, fail loudly on any refused or failed call, keep big output in files or variables, and (the three with a shell) run long commands with a grouped EXIT= marker and 200 s timeout, reading the result before a status, verdict or mutant count; /step batches its own reads and spawns every fix round and re-review fresh with item 2's inputs
found: the branch review found the first EXIT= example gave a false pass for commands joined with ; (exit 0 after a failed test run) and that reviewer.md's write scope contradicted the scratchpad redirect; fix wave 1 fixed both and two minors, shell-verified, scoped re-review clean; the global code-discovery hook may refuse Grep/Glob, covered by "check every inner result"
differs: none
open: owner question on adding SendMessage to /step for warm resumes (spec §2 G5; planner recommends no); spec §5's measure on the next /step is not yet recorded; deferred minors: an orphan wrap line in SKILL.md, and reviewer.md's big-output bullet relies on its scope sentence for the no-scratchpad case
safe: text only in four agent files and SKILL.md; no frontmatter, hooks, settings, code or tests; the paid-run gate sees every command (no shell script files); the 200 s timeout is a planned value; pinned_values_unplanned none


## Standalone after-fix blocks (agent-world:S44 Task 8)

### agent-world:S19/T2 after fix wave 1

did: the implementer acts through the REPL, one script per model turn (`$` for the shell, `tools.Read`, `tools.Grep`, `tools.Glob`, `Poll` to wait), knowing a turn is a full round-trip, its cache goes cold after 5 minutes and the calls inside a script are cheap; before editing it gathers in one script every read and search the task needs that `### Context` does not carry (the task's files, the tests beside them, what the brief names), fanned out with `Promise.allSettled`, and comes back only when a result changes the next step; it searches with `tools.Grep` and `tools.Glob`, never `grep`, `rg` or `find` through `$` (a hook may refuse them, and inside a script a refusal reads as an empty result), checks every inner result (`{error}`, a thrown MCP error, `exitCode` after `.nothrow()`), never pipes into `tail` or `head` (the exit code becomes theirs) and never runs a shell script file it wrote, running each command through `$` where the paid-run hook sees it; it redirects a test run, build or log into its scratchpad directory, or the plan's ledger directory when no scratchpad is named, returns only a summary (the exit code, the pass and fail counts, the failing names) or `preview(out)`, never a whole output or diff, and reads slices of the file when it needs them; a script awaits at most about 4 minutes in total, so a build or test that may take longer goes through `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)`, with several commands joined by `&&` inside `cmd` (a `;` hides an earlier failure) or run one call per command; past the timeout the command moves to the background with `exitCode` null, which is never a pass: the command has ended only when the file's last line is `EXIT=<n>`, only `EXIT=0` passes, and until then it waits with `Poll` and reads the file again; it starts a command unawaited only when calls come back as `(dispatched #N)`, and reads the exit code or `EXIT=` line before it reports a status or commits. Fix wave 1 (d60f571) changed the marker example to the braced form with the `&&` rule and added the ledger-directory fallback.
found: the task's first marker form (`cmd + ' > <file> 2>&1; …'`) gave a false pass: with `cmd = 'echo first && false; echo last'` it exited 0 and the file read "last\nEXIT=0"; the braced form exits 1 with "first\nEXIT=1" for `'echo first && false && echo last'` (fix wave 1's shell check, repeated by its re-review); the "Big output stays out" bullet now carries two adjacent parentheticals, the fix brief's wording (fix report).
differs: none.
open: none.
safe: agent text only (`.claude/agents/implementer.md`, one block before **Plan format.**; frontmatter untouched, no test edited); no economy or saboteur-scope code; pinned values touched: none; full check exit 0 (413 pass, 0 fail) after the task and after the fix.

### agent-world:S19/T3 after fix wave 1

did: the reviewer acts through the REPL, one script per model turn (`$`, `tools.Read`, `tools.Grep`, `tools.Glob`, and the graph tools by full name with bracket access such as `tools['mcp__codebase-memory-mcp__search_code']`, `Poll` to wait), knowing a turn is a full round-trip, its cache goes cold after 5 minutes and the calls inside a script are cheap; in its first script it starts the plan's full check unawaited when calls come back as `(dispatched #N)`, otherwise awaits it with the 200000 ms timeout, and beside it gathers the commit's diff and stat, the implementer's report, the task's text and any graph query `### Context` does not carry, fanned out with `Promise.allSettled`, and comes back only when a result changes the next step; it searches with `tools.Grep`, `tools.Glob` or the graph tools, never `grep`, `rg` or `find` through `$` (a hook may refuse them, and inside a script a refusal reads as an empty result), checks every inner result (`{error}`, a thrown MCP error, `exitCode` after `.nothrow()`), never pipes into `tail` or `head` (the exit code becomes theirs) and never runs a shell script file it wrote, running each command through `$` where the paid-run hook sees it; it redirects the full check, a diff or a log into its scratchpad directory, returns only a summary (the exit code, the pass and fail counts, the failing names) or `preview(out)`, never a whole output or diff, and reads slices of the file when it needs them; its file writes stay under `.superpowers/sdd/` (a hook enforces it for Write and Edit) except command output redirected into the scratchpad, or into the task's ledger directory when no scratchpad is named; a script awaits at most about 4 minutes, so a long run uses the braced `EXIT=` marker form with `.timeout(200000)` and commands joined by `&&` or one call per command; past the timeout the command moves to the background with `exitCode` null, never a pass: the command has ended only when the file's last line is `EXIT=<n>`, only `EXIT=0` passes, and until then it waits with `Poll` and reads the file again; it reads the full check's exit code or `EXIT=` line before writing a verdict (a check it did not see finish is not a check it ran). Fix wave 1 (d60f571) made the unawaited start conditional on `(dispatched #N)`, rewrote the scope sentence to allow scratchpad redirects with the ledger fallback, and changed the marker example to the braced form with the `&&` rule.
found: the task added scratchpad redirects beside an opening sentence that limited all of the reviewer's writes to `.superpowers/sdd/`; the task's first marker form could report `EXIT=0` after a failing command joined with `;` (fix wave 1's shell check).
differs: none.
open: the fix wave's re-review minor stands: reviewer.md's "Big output stays out" bullet has no no-scratchpad parenthetical (the fix brief asked for it only in implementer.md and saboteur.md; the opening scope sentence covers that case).
safe: agent text only (`.claude/agents/reviewer.md`, the Working in scripts block and the opening scope sentence; frontmatter and its write-scope hook untouched, no test edited); no economy or saboteur-scope code; pinned values touched: none; full check exit 0 (413 pass, 0 fail) after the task and after the fix.

### agent-world:S19/T4 after fix wave 1

did: the saboteur acts through the REPL, one script per model turn (`$`, `tools.Read`, `tools.Grep`, `tools.Glob`, `Poll` to wait), knowing a turn is a full round-trip, its cache goes cold after 5 minutes and the calls inside a script are cheap; it gathers in one script every read the mutants need that `### Context` does not carry (the changed code, the tests that should catch each mutant), fanned out with `Promise.allSettled`, and applies a mutant and starts the run that should catch it in the same script; it searches with `tools.Grep` and `tools.Glob`, never `grep`, `rg` or `find` through `$` (a hook may refuse them, and inside a script a refusal reads as an empty result), checks every inner result (`{error}`, a thrown MCP error, `exitCode` after `.nothrow()`), never pipes into `tail` or `head` (the exit code becomes theirs) and never runs a shell script file it wrote, running each command through `$` where the paid-run hook sees it; it redirects each mutant's test run into its scratchpad directory, or the plan's ledger directory when no scratchpad is named, returns only a summary (the exit code, the pass and fail counts, the failing names) or `preview(out)`, never a whole output or diff, and reads slices of the file when it needs them; it runs one mutant per script, since a loop over several mutants with builds or test runs does not fit one awaited script of about 4 minutes; a long run uses `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)` with commands joined by `&&` or one call per command; past the timeout the command moves to the background with `exitCode` null, never a pass: the command has ended only when the file's last line is `EXIT=<n>`, only `EXIT=0` passes, and until then it waits with `Poll` and reads the file again; it starts a command unawaited only when calls come back as `(dispatched #N)`, and it reads each run's exit code or `EXIT=` line before counting a mutant killed or survived (a run it did not see finish neither kills nor keeps a mutant). Fix wave 1 (d60f571) changed the marker example to the braced form with the `&&` rule and added the ledger-directory fallback.
found: the brief showed `&lt; &gt; &amp;` as display escapes, and the file holds the plain characters < > & (the review counted 0 HTML entities); the task's first marker form could report `EXIT=0` after a failing command joined with `;` (fix wave 1's shell check); the "Big output stays out" bullet now carries two adjacent parentheticals, the fix brief's wording (fix report).
differs: the plain characters < > & were written where the brief's text showed escapes; the review judged this correct.
open: none.
safe: agent text only (`.claude/agents/saboteur.md`, one block before **Plan format.**; frontmatter untouched, tests directory unchanged); no economy or saboteur-scope code (the file is the saboteur agent's text, not saboteur scope); pinned values touched: none; full check exit 0 after the task and after the fix (413 pass, 0 fail after the fix).

### agent-world:S19/T5 after fix wave 1

did: the `/step` orchestrator batches its own work as the agents do: one script gathers the reads and tool runs the next decision needs and comes back only when a result changes it; every fix round and re-review is a fresh spawn, never a resume, given the plan path, the task's brief path and the review's path for the findings, plus item 2's inputs (task number, commit range, implementer's report, digest), because a subagent idle for more than 5 minutes has a cold cache and resuming it re-writes its whole context while a fresh spawn writes only its brief and what it re-reads, and `/step` has no `SendMessage` in any case. Fix wave 1 (d60f571) added item 2's inputs to the fresh spawn, which the task review had noted as missing (the commit range).
found: the skill's frontmatter `allowed-tools` has no `SendMessage`, so the "no `SendMessage`" clause is accurate, and section 2.8's "(always a fresh spawn, so no other tool is needed)" already agrees with the new text (task review).
differs: none.
open: the fix wave's re-review minor stands: the rewrap of section 4 item 3 leaves a short orphan line ("resume. A"), cosmetic.
safe: skill text only (`.claude/skills/step/SKILL.md`: 2 lines added in section 0 and 5 in section 4 item 3 by the task, item 3 rewrapped by the fix; frontmatter, section 2.8, the 3-round cap, the blocker rule and every verdict rule untouched); no economy or saboteur-scope code; pinned values touched: none; full check exit 0 (413 pass, 0 fail) after the task and after the fix.

Sources read: SKILL.md **Fix waves.** (this step's new sentence); spec §5.5's writer rules; agent-world:S19's `task-2-report.md` to `task-5-report.md`, `task-2-review.md` to `task-5-review.md`, `fix-wave-1-report.md` and `fix-wave-1-review.md` (`.superpowers/sdd/2026-11-24-batching-and-cache-health/`); `git show` of 5655bb2, 89c2adb, 6df6878, 0282fff and d60f571; agent-world:S44 Task 8's review (`task-8-review.md`) and its reviewed blocks, each checked against those sources.

## Reviewed (agent-world:S44 Task 8)

### agent-world:S19/T2 after fix wave 1

did: the implementer acts through the REPL, one script per model turn (`$` for the shell, `tools.Read`, `tools.Grep`, `tools.Glob`, `Poll` to wait), knowing a turn is a full round-trip, its cache goes cold after 5 minutes and the calls inside a script are cheap; before editing it gathers in one script every read and search the task needs that `### Context` does not carry (the task's files, the tests beside them, what the brief names), fanned out with `Promise.allSettled`, and comes back only when a result changes the next step; it searches with `tools.Grep` and `tools.Glob`, never `grep`, `rg` or `find` through `$` (a hook may refuse them, and inside a script a refusal reads as an empty result), checks every inner result (`{error}`, a thrown MCP error, `exitCode` after `.nothrow()`), never pipes into `tail` or `head` (the exit code becomes theirs) and never runs a shell script file it wrote, running each command through `$` where the paid-run hook sees it; it redirects a test run, build or log into its scratchpad directory, or the plan's ledger directory when no scratchpad is named, returns only a summary (the exit code, the pass and fail counts, the failing names) or `preview(out)`, never a whole output or diff, and reads slices of the file when it needs them; a script awaits at most about 4 minutes in total, so a build or test that may take longer goes through `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)`, with several commands joined by `&&` inside `cmd` (a `;` hides an earlier failure) or run one call per command; past the timeout the command moves to the background with `exitCode` null, which is never a pass: the command has ended only when the file's last line is `EXIT=<n>`, only `EXIT=0` passes, and until then it waits with `Poll` and reads the file again; it starts a command unawaited only when calls come back as `(dispatched #N)`, and reads the exit code or `EXIT=` line before it reports a status or commits. Fix wave 1 (d60f571) changed the marker example to the braced form with the `&&` rule and added the ledger-directory fallback.
found: the task's first marker form (`cmd + ' > <file> 2>&1; …'`) gave a false pass: with `cmd = 'echo first && false; echo last'` it exited 0 and the file read "last\nEXIT=0"; the braced form exits 1 with "first\nEXIT=1" for `'echo first && false && echo last'` (fix wave 1's shell check; its re-review repeated the braced-form check only); the "Big output stays out" bullet now carries two adjacent parentheticals, the fix brief's wording (fix report).
differs: none.
open: none.
safe: agent text only (`.claude/agents/implementer.md`, one block before **Plan format.**; frontmatter untouched, no test edited); no economy or saboteur-scope code; pinned values touched: none; full check exit 0 (413 pass, 0 fail) after the task and after the fix.

### agent-world:S19/T3 after fix wave 1

did: the reviewer acts through the REPL, one script per model turn (`$`, `tools.Read`, `tools.Grep`, `tools.Glob`, and the graph tools by full name with bracket access such as `tools['mcp__codebase-memory-mcp__search_code']`, `Poll` to wait), knowing a turn is a full round-trip, its cache goes cold after 5 minutes and the calls inside a script are cheap; in its first script it starts the plan's full check unawaited when calls come back as `(dispatched #N)`, otherwise awaits it with the 200000 ms timeout, and beside it gathers the commit's diff and stat, the implementer's report, the task's text and any graph query `### Context` does not carry, fanned out with `Promise.allSettled`, and comes back only when a result changes the next step; it searches with `tools.Grep`, `tools.Glob` or the graph tools, never `grep`, `rg` or `find` through `$` (a hook may refuse them, and inside a script a refusal reads as an empty result), checks every inner result (`{error}`, a thrown MCP error, `exitCode` after `.nothrow()`), never pipes into `tail` or `head` (the exit code becomes theirs) and never runs a shell script file it wrote, running each command through `$` where the paid-run hook sees it; it redirects the full check, a diff or a log into its scratchpad directory, returns only a summary (the exit code, the pass and fail counts, the failing names) or `preview(out)`, never a whole output or diff, and reads slices of the file when it needs them; its file writes stay under `.superpowers/sdd/` (a hook enforces it for Write and Edit) except command output redirected into the scratchpad, or into the task's ledger directory when no scratchpad is named; a script awaits at most about 4 minutes in total, so a build or test that may take longer goes through `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)`, with several commands joined by `&&` inside `cmd` (a `;` hides an earlier failure) or run one call per command; past the timeout the command moves to the background with `exitCode` null, never a pass: the command has ended only when the file's last line is `EXIT=<n>`, only `EXIT=0` passes, and until then it waits with `Poll` and reads the file again; it starts a command unawaited only when calls come back as `(dispatched #N)`; it reads the full check's exit code or `EXIT=` line before writing a verdict (a check it did not see finish is not a check it ran). Fix wave 1 (d60f571) made the unawaited start conditional on `(dispatched #N)`, rewrote the scope sentence to allow scratchpad redirects with the ledger fallback, and changed the marker example to the braced form with the `&&` rule.
found: the task added scratchpad redirects beside an opening sentence that limited all of the reviewer's writes to `.superpowers/sdd/`; the task's first marker form could report `EXIT=0` after a failing command joined with `;` (fix wave 1's shell check).
differs: none.
open: the fix wave's re-review minor stands: reviewer.md's "Big output stays out" bullet has no no-scratchpad parenthetical (the fix brief asked for it only in implementer.md and saboteur.md; the opening scope sentence covers that case).
safe: agent text only (`.claude/agents/reviewer.md`, the Working in scripts block and the opening scope sentence; frontmatter and its write-scope hook untouched, no test edited); no economy or saboteur-scope code; pinned values touched: none; full check exit 0 (413 pass, 0 fail) after the task and after the fix.

### agent-world:S19/T4 after fix wave 1

did: the saboteur acts through the REPL, one script per model turn (`$`, `tools.Read`, `tools.Grep`, `tools.Glob`, `Poll` to wait), knowing a turn is a full round-trip, its cache goes cold after 5 minutes and the calls inside a script are cheap; it gathers in one script every read the mutants need that `### Context` does not carry (the changed code, the tests that should catch each mutant), fanned out with `Promise.allSettled`, and applies a mutant and starts the run that should catch it in the same script; it searches with `tools.Grep` and `tools.Glob`, never `grep`, `rg` or `find` through `$` (a hook may refuse them, and inside a script a refusal reads as an empty result), checks every inner result (`{error}`, a thrown MCP error, `exitCode` after `.nothrow()`), never pipes into `tail` or `head` (the exit code becomes theirs) and never runs a shell script file it wrote, running each command through `$` where the paid-run hook sees it; it redirects each mutant's test run into its scratchpad directory, or the plan's ledger directory when no scratchpad is named, returns only a summary (the exit code, the pass and fail counts, the failing names) or `preview(out)`, never a whole output or diff, and reads slices of the file when it needs them; it runs one mutant per script, since a loop over several mutants with builds or test runs does not fit one awaited script of about 4 minutes; a long run uses `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)` with commands joined by `&&` or one call per command; past the timeout the command moves to the background with `exitCode` null, never a pass: the command has ended only when the file's last line is `EXIT=<n>`, only `EXIT=0` passes, and until then it waits with `Poll` and reads the file again; it starts a command unawaited only when calls come back as `(dispatched #N)`, and it reads each run's exit code or `EXIT=` line before counting a mutant killed or survived (a run it did not see finish neither kills nor keeps a mutant). Fix wave 1 (d60f571) changed the marker example to the braced form with the `&&` rule and added the ledger-directory fallback.
found: the brief showed `&lt; &gt; &amp;` as display escapes, and the file holds the plain characters < > & (the review counted 0 HTML entities); the task's first marker form could report `EXIT=0` after a failing command joined with `;` (fix wave 1's shell check); the "Big output stays out" bullet now carries two adjacent parentheticals, the fix brief's wording (fix report).
differs: the plain characters < > & were written where the brief's text showed escapes; the review judged this correct.
open: none.
safe: agent text only (`.claude/agents/saboteur.md`, one block before **Plan format.**; frontmatter untouched, tests directory unchanged); no economy or saboteur-scope code (the file is the saboteur agent's text, not saboteur scope); pinned values touched: none; full check exit 0 after the task and after the fix (413 pass, 0 fail after the fix).

### agent-world:S19/T5 after fix wave 1

did: the `/step` orchestrator batches its own work as the agents do: one script gathers the reads and tool runs the next decision needs and comes back only when a result changes it; every fix round and re-review is a fresh spawn, never a resume, given the plan path, the task's brief path and the review's path for the findings, plus item 2's inputs (task number, commit range, implementer's report, digest), because a subagent idle for more than 5 minutes has a cold cache and resuming it re-writes its whole context while a fresh spawn writes only its brief and what it re-reads, and `/step` has no `SendMessage` in any case. Fix wave 1 (d60f571) added item 2's inputs to the fresh spawn, which the task review had noted as missing (the commit range).
found: the skill's frontmatter `allowed-tools` has no `SendMessage`, so the "no `SendMessage`" clause is accurate, and section 2.8's "(always a fresh spawn, so no other tool is needed)" already agrees with the new text (task review).
differs: none.
open: the fix wave's re-review minor stands: the rewrap of section 4 item 3 leaves a short orphan line ("resume. A"), cosmetic.
safe: skill text only (`.claude/skills/step/SKILL.md`: 2 lines added in section 0 and 5 in section 4 item 3 by the task, item 3 rewrapped by the fix; frontmatter, section 2.8, the 3-round cap, the blocker rule and every verdict rule untouched); no economy or saboteur-scope code; pinned values touched: none; full check exit 0 (413 pass, 0 fail) after the task and after the fix.
