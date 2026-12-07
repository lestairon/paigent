# Implementer spawn prompt

The orchestrator fills the `<placeholders>` and sends the block below as the prompt of an `implementer` spawn. The role rules (scripts, check, report, summary, marker) live in `.claude/agents/implementer.md`; this prompt carries only what differs per spawn.

```text
Do Task <N> of the plan: <task title>.

Work in the worktree: <worktree path>
Plan: <plan path>
Task brief (the task's full text, cut from the plan): <brief path>
Ledger directory: <ledger dir>
Report file: <ledger dir>/task-<N>-report.md
Session digest: <digest>
Note from task <N-1> (read it after the reviewed summaries): <ledger dir>/task-<N>-prep.md (<used | stale, with the fix commit range | none>)
Reviewed summaries of the sibling tasks: <paths of the task-<K>-review.md files, or none>
Marker (your very last action, holding one line: your status): <ledger dir>/.markers/<marker name>

Scene: <one or two sentences on where this task sits and what it depends on>

Rules for this spawn:
- Do all the work yourself. Never spawn a subagent, and above all never a reviewer: review of your commit is already scheduled, and a reviewer you spawn counts for nothing.
- Ask nothing mid-task. When the brief or the context is not enough, stop and report BLOCKED or DONE_WITH_CONCERNS naming what is missing.
- Run the focused test while you iterate; run the plan's full check once before the commit, as your agent file says.
- Before you report, read your own diff against the brief: anything missing, anything extra, any test that asserts nothing.
- Write the report file ending in the `## Summary` block, then return the output contract of your agent file (status, commits, tests, concerns, pinned_values_changed, summary).
```

A fix round resumes the same implementer with the review's findings and the report file; it appends a fix report and a new `## Summary` to that file, with the covering tests it ran and their output, since the reviewer reuses the check record where it can.
