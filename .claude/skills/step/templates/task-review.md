# Task review spawn prompt

The orchestrator fills the `<placeholders>` and sends the block below as the prompt of a `reviewer` spawn for one task's commit. The role rules (the check, the summary check, pass lines, amend, marker) live in `.claude/agents/reviewer.md`; this prompt carries only what differs per spawn.

```text
Review Task <N> of the plan: <task title>. This is a task gate, not a merge review.

Worktree (read only): <worktree path>
Plan: <plan path>
Task brief: <brief path>
Implementer's report: <report path>
Implementer's summary (the last `## Summary` of the report): <the five lines>
Commit range: <base>..<head>
Review package (commit list, stat and the diff with wide context): <diff path>
Note for task <N+1> (when one exists): <ledger dir>/task-<N+1>-prep.md
Ledger directory: <ledger dir>
Review file: <ledger dir>/task-<N>-review.md
Session digest: <digest>
Marker (your very last action, holding one line: your verdict): <ledger dir>/.markers/<marker name>

Binding constraints for this task, copied from the plan: <the plan's Global Constraints that apply>

How to review:
- Read the review package once; its context lines are the changed files. Read a changed file only when a hunk is cut off, and say so. Look outside the diff only to check a risk you can name, and name it.
- The report is a claim, not evidence. Check it, and its rationales, against the diff.
- Spec: what the brief asks that the diff lacks, what the diff adds that the brief does not ask, what it builds the wrong way.
- Quality: error handling, edge cases, tests that assert real behaviour, one responsibility per file, no duplicated logic block.
- Run the plan's full check as your agent file's "The check" says (reuse the implementer's record when it verifies).
- Do all of it yourself. Never spawn a subagent or a second reviewer.
- Do not change the working tree, the index, HEAD or any branch.
- Severity: critical and important block the task (wrong behaviour, a missed requirement, damage you would refuse to merge over); minor is polish. A rationale in the report never lowers a severity.
- Cite file:line for every finding.

Write the review file as your agent file says and return its output contract.
```
