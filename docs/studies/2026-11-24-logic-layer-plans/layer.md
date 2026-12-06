# agent-world:S18 split during planning: logic layer
Untagged = spec text; (reading) = my reading of an implicit point. § = spec section.

## A. Planner and split rule
- R1 When a step is too big, out of scope or multi-responsibility, the planner may return `premise: split: <path>` and writes no plan (§1, §6.1).
- R2 Split when any holds: different responsibilities; one part must merge first; only one part touches economy code; >~10 tasks (§5).
- R3 Never split when parts edit the same files, cannot be tested apart, or a part has <~4 tasks (§5).
- R4 The split rule lives in the planner's text; per part it names the clauses that apply (§2, §5).
## B. Proposal and validator
- R5 Every proposal is `plans/<date>-<slug>-split.md` with title, Backlog item, Spec, Version, Why split, Parts, Coverage, Context (§6.1).
- R6 Every part P1..Pn (numbered from 1, no gaps) has Covers, Depends on, Tasks, Responsibility, Rule check, Becomes, Task outline (§6.1).
- R7 Depends on names only existing part numbers or `none` (§6.1, §7).
- R8 Every lowest-level numbered heading of the header's spec is claimed exactly once, directly or via its parent, by a part or the not-work list (§6.1).
- R9 Part size 5–10 tasks and outline length are planner guidance, not validator checks (reading).
- R10 Version is 1 at first and +1 per revision; the planner keeps it, the validator checks only that it is an integer (reading).
## C. /step flow
- R11 On a split, /step validates (findings to the planner once), sets `split:` with status `planned`, commits on the step branch, stops and shows the parts (§6.2).
- R12 Owner comments go to a planner (same or fresh) that rewrites the proposal; the tree updates live (§6.2).
- R13 When `split:` is set, the proposal is unapproved and a `step/<id>-*` worktree exists, all together, /step resumes there and does not refuse (§6.2).
- R14 A `-split.md` file never counts as a plan claiming the item, in /step text (§6.2; placement: reading).
- R15 Plan it whole: `split:` is removed, a Decisions line links the proposal marked `Status: declined`, and planning goes on in that worktree (§6.2).
- R16 Partial approval is drop-or-defer plus revise; every approval names a version and is an explicit owner yes (§2, §6.2).
- R17 On approval each kept part becomes a step with the next free S id (never dotted), parent, the parent's spec and tests, order after the parent in dependency order, an Evidence line and Covers (§3, §6.2).
- R18 On approval, Becomes is filled, the parent's Decisions recorded, parent `in-progress`, index regenerated, merged to main, worktree removed (§6.2).
- R19 A dropped part gets no item (reading).
- R20 Children run their own /step in dependency order; "lower order not closed" ignores the child's own parent (§6.2).
- R21 When the last open child closes, the same commit closes the parent with that child's merge as `commit:` and an Evidence line listing every child (§6.2).
## D. Backlog rules
- R22 `split` is an optional path that must exist; `parent` is an optional id of an existing step (§6.3).
- R23 A parent chain never forms a cycle (§6.3).
- R24 An umbrella is exempt from two-in-progress; children stay under it, and no task adds `parallel:` (§6.3; reading).
- R25 An umbrella is closed only when every child is closed; one open after all children closed is flagged (§6.2, §6.3).
- R26 The session digest skips an umbrella that has open children (reading, from T1's title only).
## E. View
- R27 Source `split-parts` reads the proposal via the agent-world:S17 allowlist (from the step worktree until merged) into `<id>/P<n>` parts (`proposed`) with outline children `<id>/P<n>/<k>` (§6.4; `outline` kind: reading).
- R28 Parts look dashed and muted, `dropped` ones struck through; badges show Depends on, estimate, version on the parent, and `changed` from git history (§6.4).
- R29 A part's pane renders its proposal section (§6.4).
- R30 A part whose Becomes names an existing item is hidden and the item shown (§6.4).
- R31 A step-under-step edge nests a child under its parent, never repeated at criterion level (§6.4).
## F. Invariants
- R32 Items without `split:`/`parent:`, existing plans, existing tests and the agent-world:S17 agreement test behave exactly as before (§2, §3, §7).
- R33 Unapproved parts never appear in the backlog or its index (§2).

## Trace
| Task | Rules |
|---|---|
| T1 backlog rules, digest | R22 R23 R24 R25 R26 R32 |
| T2 split-rules lib | R5 R6 R7 R8 R28(changed) |
| T3 validate-plan --split | R5–R8 R32 |
| T4 view schema | R27 R31 |
| T5 tree builder | R27 R30 R31 R32 |
| T6 snapshot, routes | R27 R29 |
| T7 page | R28 |
| T8 planner text | R1–R4 R9 R10 R12 |
| T9 /step text | R11–R21 R33 |

**Orphans.** No task without a rule. §8 agent-world:S9 pilot has no task (by design, after merge). R33 holds through R17 running only on approval (T9).

Prior art (as given): Kiro EARS acceptance criteria and requirement-to-task trace; Spec Kit read-only analyze; MIA one-line headers and checkbox criteria.
