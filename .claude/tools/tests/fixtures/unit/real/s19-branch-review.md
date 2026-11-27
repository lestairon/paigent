# Whole-branch review: S19 batching and cache health

Range: c15d63c..0282fff44d2aa4dd9c4dddd101d217a27aae3cab (5 tasks, text only; 5 files, +30 lines)

## Verdict: changes_requested

## Full check (run by this reviewer, from the worktree)
- `node --test '.claude/tools/tests/*.test.mjs'`: exit 0, tests 413, pass 413, fail 0
- `node .claude/tools/backlog-check.mjs --check --root <WT>`: exit 0, "backlog: 23 items, no contradictions"
- `node .claude/tools/preflight.mjs --root <WT>`: exit 0, "preflight: configuration matches the repo"

## Critical
None.

## Important

1. **The `EXIT=` template gives a false pass when the command is compound.** Locations: .claude/agents/implementer.md:26, .claude/agents/reviewer.md:39, .claude/agents/saboteur.md:24 (the "No idle past the cache" bullet; the template text is the same in all three).
   The template is `$(cmd + ' > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e')`. The redirect and `$?` bind only to the last simple command of `cmd`. The plan's full check is three commands, and reviewer.md:36 tells the reviewer to start exactly that check with this template.
   Failure scenario: the reviewer joins the full check with `;`, the test run fails, preflight passes, the file ends `EXIT=0`, and the reviewer approves.
   Repro (run in the REPL; the demo files were removed afterwards):
   - `echo first; false; echo last` with the template: exitCode 0, file "last / EXIT=0", "first" leaked to stdout. **False pass.**
   - `echo first && false && echo last`: exitCode 1, file "EXIT=1". The exit status is correct, but the first command's output is missing from the file.
   - `{ echo first && false && echo last; }` with the template: exitCode 1, file "first / EXIT=1". **Faithful.**
   - `{ echo first; false; echo last; }`: exitCode 0, "EXIT=0". A group alone does not fix `;`.
   Fix: wrap `cmd` in a group and say that several commands are joined with `&&`, e.g. `$('{ ' + cmd + '; } > <file> 2>&1; e=$?; ...')`, or say "one template call per command". Apply the same text in all three files so they stay identical.

2. **reviewer.md contradicts its own write scope.** reviewer.md:27 says "your writes are limited to `.superpowers/sdd/`, and a hook enforces it". reviewer.md:38 says to redirect output "to a file in your scratchpad directory".
   The guard (`guard-write-scope.sh`, matcher `Write|Edit`) does not see shell redirects, so the new rule tells the reviewer to step outside a scope the same file calls enforced.
   Failure scenario: a reviewer that obeys line 27 skips the redirect and returns the whole check output into context, which defeats G3. Or it follows line 38 and breaks the stated scope; the orchestrator's brief to this reviewer also said "Write only in the ledger directory".
   Fix: for the reviewer, point the output at the ledger directory, which spec G3 allows ("under the ledger or scratchpad"). One alternative is to word line 27 as "your file edits are limited ..., scratch output goes to the scratchpad". This reviewer hit the same tension: its first demo file went to the scratchpad and was deleted, and later demos were run in the ledger directory and removed.

## Minor

1. **Re-review inputs (deferred from task 5; carried forward because the branch goes back for a fix).** .claude/skills/step/SKILL.md:149-150 gives a fresh fix-round or re-review spawn only "the plan path, the task's brief path and the review's path". reviewer.md's "You receive" also needs the commit range, task number, implementer's report and digest, and implementer.md needs the task number and digest.
   Failure scenario: a fresh re-reviewer spawned with those three paths has no commit range and reviews the wrong diff or asks for one.
   Fix: "plus item 1's and item 2's inputs".

2. **The reviewer's batch bullet asks for an unawaited start without saying when.** reviewer.md:36 says "start the plan's full check unawaited (as below)", but the bullet below allows an unawaited start only when calls come back `(dispatched #N)`.
   Failure scenario: in a permission mode that asks, the first bullet read alone leaves an unawaited check that may not run or finish before the script ends.
   Fix: "start the plan's full check (unawaited when calls are dispatched, as below)".

3. **The global hook can refuse `Grep` and `Glob` calls.** `~/.claude/hooks/cbm-code-discovery-gate` matches `Grep|Glob|Read|Search`, so the `tools.Grep` and `tools.Glob` calls the rules prescribe may themselves be refused. The "check every inner result for `{error}`" clause already covers this. Noted, no change needed.

## Checked and clean
- **Agreement across agents.** implementer, reviewer and saboteur use the same `EXIT=` convention, `.timeout(200000)`, "at most about 4 minutes in total", "null is never a pass", "only `EXIT=0` passes", the `(dispatched #N)` condition, and a "read the result before a status" clause each (commit or status, verdict, killed or survived). The planner has no backgrounding rule and no `$`, which is correct: its frontmatter has no Bash. SKILL.md (lines 23-24) defers to "as the agents do" and adds no conflicting timeout.
- **Tool names against frontmatter.** planner: fff and graph tools, Grep, Glob, all present. reviewer: Grep, Glob and the graph tools by full name, all present, and no fff named (it has none). implementer and saboteur: Read, Grep, Glob and `$` (Bash), all present. This reviewer session's `tools.list()` equals reviewer.md's frontmatter list, and it has REPL and Poll although the frontmatter lists neither. So Code Mode supplies REPL and Poll to spawned agents and maps `tools.*` to the frontmatter, which supports the rule text.
- **Scratchpad.** This spawned reviewer's environment names a session scratchpad directory. implementer and saboteur are spawned the same way, so they very likely get one too; that is inferred, not verified for those agent types. Without one, an agent would pick an ad hoc path; for the reviewer, important finding 2 already applies.
- **Paid-run safety.** No change to hooks, settings or frontmatter. `$` dispatches as Bash tool calls (this harness reported "Bash x3" for the check script), so `paid-run-gate.sh` (project, matcher Bash) and `fff-bash-gate` (global) see every command. All three shell-holding agents gained "Never write a shell script file and then run it". The `$(cmd + ...)` template keeps `cmd` visible in the Bash command string. Not weakened.
- **Contradictions with existing paragraphs.** "Graph first", "Context", "Plan format", the output contracts and "Where you work" (saboteur: throwaway worktree, nothing in the checkout; the scratchpad is outside the checkout) are all consistent with the new blocks. The one exception is important finding 2.
- **Spec coverage.** G1: batch bullets in all four agents and SKILL.md:23-24. G2: fail-loudly bullets, search-tool choice per agent, the no-shell-file rule. G3: big-output bullets; the planner keeps output in REPL variables. G4: 200 s against the spec's 240 s is a planned value, with the reasoning in Review Focus; reading the result before a status is in all three. G5: SKILL.md:149-153 says "always fresh"; adding `SendMessage` is deferred to the owner in the plan's `## Owner decisions` (recommendation: no). Non-goals and anti-goals are respected: no hooks, settings, code or test changes.
- **Allowed diff.** Only the five allowed files, body text only, with no frontmatter lines in any hunk; `.claude/tools/tests/` is untouched.

## pinned_values_unplanned
None. The diff is text only. The one numeric value, `.timeout(200000)` (about 4 min), is named in the plan's Review Focus.
