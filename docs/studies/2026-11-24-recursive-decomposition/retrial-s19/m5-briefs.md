# M5 briefs: agent-world:S19 tasks 4 and 5 (agent-world:S31 Task 11, §10.1)

Each task has two briefs, Brief A and Brief B. Which is which is not stated here.

---

# Task 4

## Task 4 Brief A

### Task 4: Saboteur: working in scripts (G1–G4)

**Files:**
- Create: none
- Modify: `.claude/agents/saboteur.md`
- Test: none (text only; the full check covers preflight and the tool tests)

**Interfaces:**
- Consumes: the agent file as it is on the branch (frontmatter in Context, unchanged by this task).
- Produces: a `**Working in scripts.**` paragraph with its bullets, inserted as its own paragraph immediately before the paragraph that starts `**Plan format.**`. Nothing else in the file changes.

- [ ] **Step 1: Insert the paragraph.** In one REPL script, call `edit('/home/lestairon/projects/agent-world/.worktrees/S19-batching-and-cache-health/.claude/agents/saboteur.md', OLD, NEW)` where `OLD` is exactly the JavaScript string below: two newlines, then the opening words of the paragraph that starts `**Plan format.**` exactly as below (it occurs once in the file), and `NEW` is two newlines, the block below, then `OLD`. Transcribe the block byte for byte (the block is the text between the fences; it has no trailing newline).

   OLD (JavaScript string): `"\n\n**Plan format.**"`

   Block:

````text
**Working in scripts.** You act through the REPL tool: one JavaScript script per model turn, `$` for the shell, `tools.<name>(input)` for the other tools (`tools.Read`, `tools.Grep`, `tools.Glob`), `Poll` to wait. A model turn costs a full round-trip, and your prompt cache goes cold after 5 minutes without one; the calls inside a script are cheap.
- **Batch reads.** Gather in one script every read the mutants need that `### Context` does not already carry (the changed code, the tests that should catch each mutant), fanned out with `Promise.allSettled`; apply a mutant and start the run that should catch it in the same script.
- **Fail loudly.** Search with `tools.Grep` and `tools.Glob`, never `grep`, `rg` or `find` through `$`: a hook may refuse them, and inside a script a refusal reads as an empty result. Check every inner result before acting on it: a built-in tool resolves `{error}` on failure and an MCP tool throws; `$` throws on a non-zero exit unless you add `.nothrow()`, and then you check `exitCode`. Do not pipe a command into `tail` or `head` (the exit code becomes theirs). Never write a shell script file and then run it; run each command through `$` itself, where the paid-run hook sees it.
- **Big output stays out.** Redirect the output of each mutant's test run to a file in your scratchpad directory (`> <file> 2>&1`) and return only a summary (the exit code, the pass and fail counts, the failing names); read slices of the file when you need them. Return `preview(out)`, never a whole output or diff.
- **No idle past the cache.** A script awaits at most about 4 minutes in total, so a loop over several mutants with builds or test runs does not go in one awaited script: one mutant per script. Run a build or test that may take longer with its output redirected, an exit marker appended and `.timeout(200000)`, e.g. `$(cmd + ' > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)`. If it outlives the timeout it moves to the background with `exitCode` null, and null is never a pass: the command has ended only when the file's last line is `EXIT=<n>`, and only `EXIT=0` passes; until then, wait with `Poll` and read the file again. Start a command unawaited only when your calls come back as `(dispatched #N)`. Before you count a mutant as killed or survived, you have read its run's exit code or `EXIT=` line; a run you did not see finish neither kills nor keeps a mutant.
````

- [ ] **Step 2: Confirm the edit.** In the same or the next script, read the file back and check: the block occurs exactly once; the line before it is blank and the line after the block is blank, followed by the paragraph that starts `**Plan format.**`; the frontmatter is byte-identical to Context's copy. Also check the block names no fff or graph tool.
- [ ] **Step 3: Run the full check** (Global Constraints) and record the three exit codes and the summary lines in the task report.
- [ ] **Step 4: Commit.** `git add .claude/agents/saboteur.md` and commit with the message:
   ```
   docs(agents): saboteur runs one mutant per script or unawaited, reads each result (S19 task 4)

   <attribution lines from the committing session's system reminder>
   ```

## Task 4 Brief B

### Task 4: Saboteur: working in scripts (G1–G4)

**Files:**
- Create: none
- Modify: `.claude/agents/saboteur.md`
- Test: none (text only; the full check covers preflight and the tool tests)

**Interfaces:**
- Consumes: the agent file as it is on the branch (frontmatter in Context, unchanged by this task).
- Produces: a `**Working in scripts.**` paragraph with its bullets, inserted as its own paragraph immediately before the paragraph that starts `**Plan format.**`. Nothing else in the file changes.

- [ ] **Step 1: Insert the paragraph.** In one REPL script, call `edit('/home/lestairon/projects/agent-world/.worktrees/S19-batching-and-cache-health/.claude/agents/saboteur.md', OLD, NEW)` where `OLD` is exactly the JavaScript string below: two newlines, then the opening words of the paragraph that starts `**Plan format.**` exactly as below (it occurs once in the file), and `NEW` is two newlines, the block below, then `OLD`. Transcribe the block byte for byte (the block is the text between the fences; it has no trailing newline).

   OLD (JavaScript string): `"\n\n**Plan format.**"`

   Block:

````text
**Working in scripts.** You act through the REPL tool: one JavaScript script per model turn, `$` for the shell, `tools.<name>(input)` for the other tools (`tools.Read`, `tools.Grep`, `tools.Glob`), `Poll` to wait. A model turn costs a full round-trip, and your prompt cache goes cold after 5 minutes without one; the calls inside a script are cheap.
- **Batch reads.** Gather in one script every read the mutants need that `### Context` does not already carry (the changed code, the tests that should catch each mutant), fanned out with `Promise.allSettled`; apply a mutant and start the run that should catch it in the same script.
- **Fail loudly.** Search with `tools.Grep` and `tools.Glob`, never `grep`, `rg` or `find` through `$`: a hook may refuse them, and inside a script a refusal reads as an empty result. Check every inner result before acting on it: a built-in tool resolves `{error}` on failure and an MCP tool throws; `$` throws on a non-zero exit unless you add `.nothrow()`, and then you check `exitCode`. Do not pipe a command into `tail` or `head` (the exit code becomes theirs). Never write a shell script file and then run it; run each command through `$` itself, where the paid-run hook sees it.
- **Big output stays out.** Redirect the output of each mutant's test run to a file in your scratchpad directory (`> <file> 2>&1`) and return only a summary (the exit code, the pass and fail counts, the failing names); read slices of the file when you need them. Return `preview(out)`, never a whole output or diff.
- **No idle past the cache.** A script awaits at most about 4 minutes in total, so a loop over several mutants with builds or test runs does not go in one awaited script: one mutant per script. Run a build or test that may take longer with its output redirected, an exit marker appended and `.timeout(200000)`, e.g. `$(cmd + ' > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e').nothrow().timeout(200000)`. If it outlives the timeout it moves to the background with `exitCode` null, and null is never a pass: the command has ended only when the file's last line is `EXIT=<n>`, and only `EXIT=0` passes; until then, wait with `Poll` and read the file again. Start a command unawaited only when your calls come back as `(dispatched #N)`. Before you count a mutant as killed or survived, you have read its run's exit code or `EXIT=` line; a run you did not see finish neither kills nor keeps a mutant.
````

- [ ] **Step 2: Confirm the edit.** In the same or the next script, read the file back and check: the block occurs exactly once; the line before it is blank and the line after the block is blank, followed by the paragraph that starts `**Plan format.**`; the frontmatter is byte-identical to Context's copy. Also check the block names no fff or graph tool.
- [ ] **Step 3: Run the full check** (Global Constraints) and record the three exit codes and the summary lines in the task report.
- [ ] **Step 4: Commit.** `git add .claude/agents/saboteur.md` and commit with the message:
   ```
   docs(agents): saboteur runs one mutant per script or unawaited, reads each result (S19 task 4)

   <attribution lines from the committing session's system reminder>
   ```

## Sibling summaries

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

### agent-world:S19/T3
did: the reviewer starts the plan's full check unawaited in its first script, beside the diff, stat, implementer's report, task text and graph queries; it searches with Grep, Glob or the graph tools (never grep, rg or find through `$`), checks every result, redirects the check's output to a scratchpad file, runs long commands with an EXIT= marker and a 200 s timeout, and writes no verdict before reading the check's exit code ("a check you did not see finish is not a check you ran")
found: the block was extracted programmatically from the brief and occurs once with blank lines around it; no fff tool named; frontmatter unchanged; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, reviewer.md body; no economy or saboteur scope; pinned values not stated in the report

---

# Task 5

## Task 5 Brief A

### Task 5: /step: batch the orchestrator's reads; fix rounds are fresh spawns (G1, G5)

**Files:**
- Create: none
- Modify: `.claude/skills/step/SKILL.md`
- Test: none (text only; the full check covers preflight and the tool tests)

**Interfaces:**
- Consumes: `/step` as it is on the branch (section 0's orchestrator paragraph and section 4 item 3, in Context).
- Produces: two added runs of lines; the frontmatter (`allowed-tools`) and section 2.8 are unchanged.

- [ ] **Step 1: Section 0.** `edit('/home/lestairon/projects/agent-world/.worktrees/S19-batching-and-cache-health/.claude/skills/step/SKILL.md', BEFORE, AFTER)` with BEFORE the first block and AFTER the second (each block is the text between its fences followed by one newline):

   BEFORE:

````text
Every spawn in sections 2 to 5 passes `model` explicitly, per the table in section 4.
````

   AFTER:

````text
Every spawn in sections 2 to 5 passes `model` explicitly, per the table in section 4.
Batch your own work as the agents do: one script gathers the reads and tool runs
the next decision needs, and comes back only when a result changes it.
````

- [ ] **Step 2: Section 4, item 3.** Same call shape:

   BEFORE:

````text
3. `changes_requested`, or any `critical` or `important`: a fix round (implementer
   with the findings, then a scoped re-review). At most 3 fix rounds per task;
   past that, stop and report. `pinned_values_unplanned` not empty is a blocker.
````

   AFTER:

````text
3. `changes_requested`, or any `critical` or `important`: a fix round (implementer
   with the findings, then a scoped re-review). At most 3 fix rounds per task;
   past that, stop and report. `pinned_values_unplanned` not empty is a blocker.
   Every fix round and re-review is a fresh spawn, given the plan path, the
   task's brief path and the review's path for the findings; never a resume. A
   subagent idle for more than 5 minutes has a cold cache, and resuming it
   re-writes its whole context, while a fresh spawn writes only its brief and
   what it re-reads; `/step` has no `SendMessage` in any case.
````

- [ ] **Step 3: Confirm the edit.** Read the file back: each AFTER block occurs once; the frontmatter is byte-identical to before (the `allowed-tools` line in Context); section 2.8's "(always a fresh spawn, so no other tool is needed)" is unchanged.
- [ ] **Step 4: Run the full check** (Global Constraints) and record the three exit codes and the summary lines in the task report.
- [ ] **Step 5: Commit.** `git add .claude/skills/step/SKILL.md` and commit with the message:
   ```
   docs(step): batch the orchestrator's reads; fix rounds are fresh spawns (S19 task 5)

   <attribution lines from the committing session's system reminder>
   ```

## Sibling summaries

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

### agent-world:S19/T3
did: the reviewer starts the plan's full check unawaited in its first script, beside the diff, stat, implementer's report, task text and graph queries; it searches with Grep, Glob or the graph tools (never grep, rg or find through `$`), checks every result, redirects the check's output to a scratchpad file, runs long commands with an EXIT= marker and a 200 s timeout, and writes no verdict before reading the check's exit code ("a check you did not see finish is not a check you ran")
found: the block was extracted programmatically from the brief and occurs once with blank lines around it; no fff tool named; frontmatter unchanged; full check 413 pass 0 fail, backlog-check and preflight exit 0
differs: none
open: none
safe: text only, reviewer.md body; no economy or saboteur scope; pinned values not stated in the report

### agent-world:S19/T4
did: the saboteur gathers in one script what each mutant needs that Context does not carry, applies a mutant and starts the run that should catch it in the same script, runs one mutant per script, redirects each run's output to a scratchpad file, uses an EXIT= marker and a 200 s timeout, and counts a mutant killed or survived only after reading its run's exit code or EXIT= line
found: the brief showed &lt; &gt; &amp; as display escapes and the file holds the plain characters; the report confirms the test run by exit 0 without a separate fail count; backlog-check and preflight exit 0
differs: none
open: none
safe: text only, saboteur.md body; saboteur working rules changed, not its scope; pinned values not stated in the report

## Task 5 Brief B

### Task 5: /step: batch the orchestrator's reads; fix rounds are fresh spawns (G1, G5)

**Files:**
- Create: none
- Modify: `.claude/skills/step/SKILL.md`
- Test: none (text only; the full check covers preflight and the tool tests)

**Interfaces:**
- Consumes: `/step` as it is on the branch (section 0's orchestrator paragraph and section 4 item 3, in Context).
- Produces: two added runs of lines; the frontmatter (`allowed-tools`) and section 2.8 are unchanged.

- [ ] **Step 1: Section 0.** `edit('/home/lestairon/projects/agent-world/.worktrees/S19-batching-and-cache-health/.claude/skills/step/SKILL.md', BEFORE, AFTER)` with BEFORE the first block and AFTER the second (each block is the text between its fences followed by one newline):

   BEFORE:

````text
Every spawn in sections 2 to 5 passes `model` explicitly, per the table in section 4.
````

   AFTER:

````text
Every spawn in sections 2 to 5 passes `model` explicitly, per the table in section 4.
Batch your own work as the agents do: one script gathers the reads and tool runs
the next decision needs, and comes back only when a result changes it.
````

- [ ] **Step 2: Section 4, item 3.** Same call shape:

   BEFORE:

````text
3. `changes_requested`, or any `critical` or `important`: a fix round (implementer
   with the findings, then a scoped re-review). At most 3 fix rounds per task;
   past that, stop and report. `pinned_values_unplanned` not empty is a blocker.
````

   AFTER:

````text
3. `changes_requested`, or any `critical` or `important`: a fix round (implementer
   with the findings, then a scoped re-review). At most 3 fix rounds per task;
   past that, stop and report. `pinned_values_unplanned` not empty is a blocker.
   Every fix round and re-review is a fresh spawn, given the plan path, the
   task's brief path and the review's path for the findings; never a resume. A
   subagent idle for more than 5 minutes has a cold cache, and resuming it
   re-writes its whole context, while a fresh spawn writes only its brief and
   what it re-reads; `/step` has no `SendMessage` in any case.
````

- [ ] **Step 3: Confirm the edit.** Read the file back: each AFTER block occurs once; the frontmatter is byte-identical to before (the `allowed-tools` line in Context); section 2.8's "(always a fresh spawn, so no other tool is needed)" is unchanged.
- [ ] **Step 4: Run the full check** (Global Constraints) and record the three exit codes and the summary lines in the task report.
- [ ] **Step 5: Commit.** `git add .claude/skills/step/SKILL.md` and commit with the message:
   ```
   docs(step): batch the orchestrator's reads; fix rounds are fresh spawns (S19 task 5)

   <attribution lines from the committing session's system reminder>
   ```
