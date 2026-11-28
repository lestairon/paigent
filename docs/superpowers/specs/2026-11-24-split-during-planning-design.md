# Split during planning — design

**Date:** 2026-11-24 · **Status:** draft for owner approval · **Delivers through:** `/step`, as a new backlog step · **Builds on:** S17 (backlog view, `docs/superpowers/specs/2026-11-23-backlog-view-design.md`)

## 1. Intent

The owner wants a big idea broken into its components and shown as a tree,
so that work stops landing as one oversized branch with many moving parts.
The split happens only when a step warrants it: it is too big, it reaches
outside its scope, or it carries more than one responsibility. Steps must not
become tickets: each child step still has its own plan and tasks.

The planner decides whether to split, because the questions that decide a
split ("do the parts edit the same files?", "can they be tested apart?",
"does it fit one branch?") need the code, and only the planner reads it. The
proposal is a file the backlog view shows as nodes under the idea, so the
owner sees the components before approving them.

S9 (v0-E world substance) is the pilot (section 8).

## 2. Goals, non-goals, anti-goals

**Goals**
- The planner can return a split instead of a plan, written as a proposal
  file with parts, the spec sections each covers, dependencies, a task
  estimate and the reasons.
- `/step` stops on a split the way it stops on a stale premise, records the
  proposal on the item and shows it to the owner.
- The backlog view shows proposed parts under their step as distinct
  "proposed" nodes, live while the proposal is revised.
- After the owner approves, the orchestrator turns each part into a backlog
  step with `parent: <id>`; the view nests children under the parent; each
  child goes through its own `/step` in dependency order.
- The parent closes when its last child closes.
- The split rule (section 5) is written where the planner reads it.

**Non-goals**
- A separate "break this down" stage before planning; brainstorming → spec →
  item already covers it.
- Editing the tree in the page; the page stays read-only (S17).
- Splitting criteria, or splitting a child again in this step (a child that
  is still too big simply gets its own split proposal through the same path).
- Automatic approval: no part becomes an item without the owner's yes.

**Anti-goals**
- Tickets: parts of one or two tasks.
- Unapproved proposals in the backlog or its index.
- A parent that shows `closed` while a child is open, or two children
  running at once without a `parallel:` reason.
- Changing how existing items, plans or the S17 view behave for items without
  `split:` or `parent:`.

## 3. Constraints

- The planner writes only under `docs/superpowers/plans/` and
  `.superpowers/sdd/` (write guard); the proposal goes in the plans directory.
- Step ids feed branch names `step/<id>-<slug>`, read by
  `/^(?:refs\/heads\/)?step\/([A-Za-z][A-Za-z0-9]*)-/`: children take the
  next free `S` ids (S18, S19…), never dotted ids.
- `order` is an integer; `backlog-check` rules (`lib/backlog-rules.mjs`)
  check kinds, statuses, paths, closed-on-main and "two in-progress".
- Tooling only: dependency-free Node in `.claude/tools/`, tests in
  `.claude/tools/tests/*.test.mjs`; skill and agent text in `.claude/`.
- Changes to `backlog-parse`, `backlog-rules`, `validate-plan` are additive:
  existing items and plans validate exactly as before; existing tests pass
  unedited.

## 4. Approaches

1. **Proposal file, approved parts become items (chosen by the owner,
   2026-11-24).** A cheap, revisable draft the owner sees in the tree;
   items only after approval.
2. **Split straight into backlog items with a "proposed" status.** Simpler
   view, but unapproved proposals clutter the backlog and its index, each
   revision edits several items, and the planner cannot write items.
   Dropped.
3. **One plan with phases on one branch.** Keeps the idea as one step, the
   thing being avoided. Dropped.

## 5. The split rule (planner guidance)

A step is the right size when it merges on its own and leaves `main`
working, has one responsibility (one subsystem or one kind of risk), can be
judged on its own, and needs a few tasks of real work. Measured on the 16
past steps (2026-11-24): plan tasks per step median 8, range 3–22; S13 (22
tasks, 114 files across 9 areas) is the one clear outlier.

**Split** when any holds: the parts touch different responsibilities; one
part must merge before another can start; one part touches economy code
(ledger, Spark, prices) and the rest does not; the plan would exceed about
10 tasks.
**Do not split** when the parts edit the same files, cannot be tested apart,
or a part would have fewer than about 4 tasks; such parts stay tasks.
The planner states, per part, which clauses apply.
(2026-11-28, S51: the numeric clauses above, "exceed about 10 tasks", "fewer
than about 4 tasks" and "5–10 tasks" a part, are retired by the owner; size
comes from the work and splits are for scope only. See `.claude/agents/planner.md`.)

## 6. Design

### 6.1 The planner's new outcome

The planner's output contract gains `premise: split: <proposal path>`. It
writes `docs/superpowers/plans/<date>-<slug>-split.md` and no plan. The
proposal format (checked by a new validator mode, `validate-plan.mjs --split`):

- title `# <Name> Split Proposal`; header lines `**Backlog item:** <id>`,
  `**Spec:** <path>`, `**Version:** <n>` (1 on the first proposal, +1 on each
  revision);
- `## Why split` (which section 5 clauses apply to the whole);
- `## Parts`: one `### P<n>: <title>` per part, numbered from 1, each with
  `**Covers:**` (spec sections), `**Depends on:**` (part numbers or
  `none`), `**Tasks (estimate):**` (integer), `**Responsibility:**` (one
  line), `**Rule check:**` (the clauses for this part), and
  `**Becomes:**` (`—` until approval, then the child id, or `dropped — <reason>`);
  then `**Task outline:**`, a list of the task titles the part expects, as
  many as the estimate (2026-11-28, S51: the 5–10 count retired) (an outline,
  not a plan: the child's own planner writes the real tasks);
- `## Coverage`: every spec section mapped to exactly one part, or named
  as not work / out of scope with a reason (no gaps, no overlaps).

**Sections (my call).** The unit of coverage is the spec's numbered headings
(`## N.` and `### N.M`). A part may claim a whole top-level section (`§4`,
meaning all its sub-sections) or individual sub-sections (`§4.1`, `§4.2`).
The validator reads the spec named in the header, lists its numbered
headings, and checks that every lowest-level heading is claimed exactly once,
directly or through its parent, by a part or by the not-work list (for S9:
§1 Why, §2 Goals, §12 Constraints, §13 Left to the builder, §14 Open for
later).

The planner also writes its usual `### Context` excerpts into the proposal,
so each child's planner starts from them.

### 6.2 `/step` on a split

Section 2.4 gains a branch: on `premise: split`, run the split validator
(findings back to the planner once, as for plans), set the item's
`split: <proposal path>` (status stays `planned`), commit the proposal and
the item on the step branch, then stop and present the parts to the owner.
The worktree stays; the view shows the proposal from it while it is in
flight.

Revisions: the owner's comments go to a planner (the same one if the
session is still open, else a fresh one given the proposal, the item and the
comments), which rewrites the proposal and bumps `**Version:**`; the tree
updates live.

**Re-entry across sessions (my call).** Review may take days. `/step`
section 1 recognises an item with `split:` set whose proposal is not yet
approved, and whose `step/<id>-*` worktree exists: instead of stopping on
"a plan already claims it" or "one in flight", it resumes the split in that
worktree, reading the proposal, the item's Decisions and the owner's message.
A `-split.md` file does not count as a plan claiming the item. The S17 view
shows the proposal from the worktree the whole time.

**Outcomes other than approval (my call).**
- *Plan it whole:* the item's `split:` field is removed, a Decisions line
  records the choice and links the proposal (kept as a record, with a
  `**Status:** declined` header line), and `/step` continues to a normal plan
  in the same worktree.
- *Partial approval* is not a separate path: the owner asks for the unwanted
  parts to be dropped (`Becomes: dropped — <reason>`) or deferred to a new
  idea, the proposal is revised, and the owner approves that version as a
  whole. Approval always names a version.

**On approval** (an explicit owner yes), the orchestrator, on the same
branch: creates one step item per part with the next free `S` id,
`parent: <id>`, the parent's `spec`, the parent's `tests`, `order` after
the parent in dependency order, an Evidence line naming the proposal and
the part, and the part's `Covers` in the body; fills each part's
`**Becomes:**`; records the approval under the parent's Decisions; sets the
parent `in-progress`; regenerates the index; commits; merges the branch to
`main` (section 7 of `/step`); removes the clean worktree. Each child then
runs through `/step` as usual, in dependency order. `/step` section 1's
"lower order not closed" check ignores the child's own parent.

**Closing the parent (my call).** When the last open child closes (`/step`
section 7), the same commit on `main` sets the parent `closed` with `commit:`
that child's merge and an Evidence line listing the children. `backlog-check`
flags a parent still open after all its children closed.

### 6.3 Backlog rules

- New optional fields: `split` (path, must exist) and `parent` (an item id
  that must exist and be a step).
- A step with children is an umbrella: it is excluded from the
  two-in-progress rule; it may be `closed` only when every child is
  `closed`, and its `commit` is the last child's merge.
- A child's `parent` must not form a cycle.

### 6.4 The backlog view

- A new source type `split-parts` reads the proposal named by a step's
  `split:` field (through the S17 allowlist) and yields `part` nodes:
  id `<step id>/P<n>`, title, status `proposed` (dashed, muted), the
  `Depends on` list as a badge, the estimate as text, and its task outline as
  proposed child nodes (`<step id>/P<n>/<k>`). The pane renders the part's
  section of the proposal. A part marked `dropped` shows struck through. The
  proposal's version shows on the parent; parts whose text changed since the
  previous version (from git history of the proposal file) get a `changed`
  badge.
- A part whose `Becomes:` names an existing item is not shown; the item
  is.
- A new edge `{ child: "step", parent: "step", field: "parent" }` nests a
  child step under its parent (under the parent's criteria as today; a
  child is not repeated at the criterion level).
- `schema.json` declares the new kind, statuses and edge; the S17 tree
  builder's code gains the step-under-step edge and the parts source.

## 7. Testing

- The split validator on fixture proposals (valid, missing coverage,
  overlap, bad numbering, a dangling dependency).
- Backlog rules on fixture items (umbrella closing early, unknown parent,
  cycle, two in-progress children vs umbrella exemption).
- Tree builder: parts under a step, a part replaced by its item, a child
  nested under its parent; the S17 agreement test still passes.
- The `/step` and planner text changes are checked by the pilot (section 8),
  not by tests.

## 8. The S9 pilot, marks set before it runs

After this step merges, S9 goes through `/step`. The split is judged good
if all hold:
- ~~each child step's plan has 5–10 tasks;~~ (retired 2026-11-28, S51: no size target)
- no child is split again;
- no follow-up fix step is scoped from a child after it merges;
- no task needs more than 2 fix rounds;
- the owner answers yes to "can I track this now?".

If the planner does not split S9, that is itself a result, recorded with its
reasons. Results go on S9's item as evidence; the rule in section 5 is
revised from them.

## 9. Left to the builder

- The exact look of proposed parts in the page, within: visibly different
  from items, dependencies readable.
- How the split validator shares code with `checkPlan`.
- Wording of the planner and `/step` text, within sections 5 and 6.

## 10. Later, not in this step

Two follow-up steps, agreed in order with the owner on 2026-11-24, each to get
its own design:
- **What Claude changed, as a tree** (next after this step). Under each task:
  first *why* (the task's intent and the implementer's own summary), then
  *what changed* (commits grouped by area, files, line counts), last *whether
  it is safe* (review verdict and findings, economy code touched). The task
  being worked on shows its worktree's uncommitted changes live. Read-only.
- **Requests from the page** (after that). A thread per node in plain
  language, one guarded write route limited to request files, a pending line
  in the session-start digest, and `/step` picking requests up (the re-entry
  path of 6.2 is the base). A throwaway mock of it was tried on 2026-11-24.

Launching Claude sessions from the page stays under study.
