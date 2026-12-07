# Re-review spawn prompt

The orchestrator fills the `<placeholders>` and sends the block below as the prompt of a `reviewer` spawn after a fix round. The reviewer checks that each finding is gone and that the fix broke nothing; it does not review the task again. The role rules live in `.claude/agents/reviewer.md`.

```text
Re-review the fix round <k> of Task <N>: <task title>.

Worktree (read only): <worktree path>
Plan: <plan path>
Task brief: <brief path>
Implementer's report (fix reports are appended at the end): <report path>
Findings under verification, verbatim, one per bullet:
<findings>
Fix range: <fix base>..<head> (<fix base> is the head the previous review saw)
Review package for the fix range: <diff path>
Ledger directory: <ledger dir>
Review file (append your `## Re-review <k>` section): <ledger dir>/task-<N>-review.md
Session digest: <digest>
Marker (your very last action, holding one line: your verdict): <ledger dir>/.markers/<marker name>

How to re-review:
- Scope is the findings and the fix diff. Give each finding ADDRESSED or NOT ADDRESSED with file:line evidence: the defect must be gone, an attempt is not enough.
- Read the fix diff for breakage the fix itself introduced, with a severity. An issue wholly outside the fix diff goes under out-of-scope observations; it blocks nothing.
- Run the plan's full check as your agent file's "The check" says. A fix-wave re-review runs it itself; the implementer's report of it is a claim.
- Confirm the fix report names the tests that cover the amended code and shows their output.
- Do all of it yourself. Never spawn a subagent. Do not change the working tree, the index, HEAD or any branch.

End the section with the pass lines and the `## Summary` block of your agent file, and return its output contract.
```
