# Pipeline from the studies — design

**Date:** 2026-11-24 (revised the same day around the unit) · **Revised:** 2026-11-25 by S32 (§5.3, §5.5, §5.8, §10.1, §10.3) · **Status:** approved by the owner 2026-11-24 · **Delivers through:** `/step`, as one new step the planner is expected to split (S18) · **Builds on:** S17 (backlog view), S18 (split during planning), S19 (batching and cache health) · **Evidence:** `docs/studies/2026-11-24-recursive-decomposition/` (`study.md`, `adapt.md`), `docs/studies/2026-11-24-logic-layer-plans/`, `docs/studies/2026-11-24-speculation-and-lanes/`, `docs/studies/2026-11-24-command-batching/study.md`, `docs/studies/2026-11-24-cache-health/study.md` · **Marks:** [owner] decided by the owner; (my call) the spec author's call; [study] a study finding the owner read but did not decide

## 1. Intent

Five studies ran on 2026-11-24. This spec turns their useful results into one
design, built around one idea: **every piece of work is a unit**, with the
same shape at every level, read two ways, by agents and by the owner.

The problem is ours, and specific: "The gap is what we are solving with the
harness we're using (CC), it's capabilities, and the nature of this project,
plus what we have built together. … We are planned to make educated guesses
based on those studies, and create proposals that align with what we're
looking for." [owner] So there are no more trials before building. The papers
give the guesses; the build measures them (section 10).

The problem is not only cost or order, "but also how information is presented.
Humans can keep in memory so much… Another problem is visibility of changes,
history … I also do not want to sacrifice task quality nor how the information
is organized for agents, so both humans and agents can navigate through their
own paths, while both are linked in goals, progress." [owner]

Sections 5 to 10 are work, one responsibility each, for the S18 split.

## 2. Goals, non-goals, anti-goals

**Goals**
- G1 One unit type at every level, with one id, a parent, children and
  dependencies. Every later section speaks in units.
- G2 The owner follows any unit in the backlog view without opening its
  files: name, why, summary, progress, safe?, what changed and why. [owner]
- G3 Agents keep their full context; summaries are added beside briefs and
  reports, never in place of them. [owner]
- G4 A failing hard check always blocks; no reviewer verdict overrides it.
- G5 The owner never writes rules by hand, and reads them as pictures. [owner]
- G6 The next unit can start before the current check ends (read ahead,
  lanes), and `main` only receives checked trees.
- G7 The auto-mode description, the search gate and the live-run build rule
  are made correct, without breaking projects that share global files.
- G8 Every later `/step` records the numbers that test these guesses.

**Non-goals**
- Edit speculation (section 12); lanes for steps that are not children of
  one split; trials before building [owner].
- Editing anything from the page; the view stays read-only (S17).
- `SendMessage` in `/step` (the owner's open question on S19); a
  between-task prompt queue (declined [owner]).

**Anti-goals**
- A new store. Each unit field is read from where it already lives (5.2).
- A summary that replaces a brief, an excerpt or a report.
- Rules that hide the spec's gaps, or a trace citing ids nobody built.
- Any change that makes an old spec, plan, item or ledger invalid.
- Any change to a global file (`~/.claude/`) inside a step commit.

## 3. Constraints

- Tooling only: dependency-free Node in `.claude/tools/`, tests in
  `.claude/tools/tests/*.test.mjs`; agent and skill text in `.claude/`.
- Changes to `validate-plan`, `plan-rules`, `split-rules`, `backlog-rules`
  and the view are additive. Existing plans, proposals, items, ledgers and
  tests pass unedited.
- The ledger's cost table keeps its header exactly
  (`| step | agent | model | tokens | duration |`): `lib/view-ledger.mjs`
  matches it anchored, so a new column would blind S17's cost reader. New
  ledger data goes in new `##` blocks of `progress.md` (5.6, 5.8).
- The planner writes only plans and ledgers (write guard). It cannot edit a
  spec, so it cannot edit rules.
- The view reads only through the S17 allowlist (`lib/view-paths.mjs`).
- Global files (`~/.claude/settings.json`, `~/.claude/hooks/*`) are the
  owner's. A step may propose a change to them, as a diff the owner applies.
- No child of this spec edits the split rule or the proposal format until
  S9's split-pilot marks are recorded (section 11).

## 4. Approaches

1. **One organizing model, the unit, with the studies' mechanisms expressed in
   it (chosen, my call).** The recursive-decomposition study found the same six
   problems at every level (size, order, checking, merging, presentation,
   history). One shape answers them once. Rules become the unit's rules,
   running ahead and lanes become one mechanism, and the view shows units.
2. **A feature list, one section per study** (the previous draft). The human
   side stayed a gap: nothing said what the owner sees for a task, or how a
   step's history reads. Dropped.
3. **Trial first, build after.** Ruled out by the owner; the trial's marks
   move into section 10. [owner]
4. **Rule ids in the plan.** Dropped: plan-owned ids do not survive a split
   or a replan. The plan keeps a readings list (6.4).

## 5. The unit

### 5.1 One unit, every level

A unit is any piece of work: an idea (an umbrella item), a step, a part of a
split, a task of a plan. Commands and model turns stay inside the agent and
appear only as counts (section 10). Each unit has:

- **id**, stable, never reused: the item id (`S19`), the part (`S9/P2`), the
  task (`S19/T3`). An idea is its umbrella item; no new id kind (my call).
  A proposed part is the unit `S9/P2`; once approved it resolves to its
  child item, with `S9/P2` kept as an alias, so one unit has one pane. The
  link is the parent's `split:` plus part number, or `covers:` (6.6).
- **parent** and **children**, with **depends on** edges. A graph, not a
  tree: a child may depend on a sibling, and lanes (8.4) are siblings with no
  edge between them.
- **worker kind**: owner, planner, implementer, reviewer, script.
- **checks**, each `hard` or `soft` (5.3).
- **status**, a rung on a ladder, rolled up from children (5.4).

The agent view and the human view are two readings of the same unit, joined
by its id. Neither is written from the other's text. [study]

### 5.2 Fields, and where each already lives

Most fields are read, not written. "New" marks the only new writing.

| Field | Agent view | Human view | Lives in |
|---|---|---|---|
| name | | two to five words | item `title`; plan task heading; part title |
| why | full why | one line | spec §1 and the item body; the task's goal line |
| rules in scope | ids and clauses | rules tab (7.3) | spec rules blocks (section 6) |
| inputs | full excerpts and paths, as plans carry today | — | plan `### Context`, task brief |
| sibling summaries | read first, full record reachable | — | ledger reports (5.5) |
| return block | fixed form | summary | implementer report, **new** `summary` field (5.5) |
| checks and results | runs them | ladder, safe? | plan full check; reviews; saboteur; `backlog-check` |
| attempts, fault | read on a retry | in history | **new** `## Attempts` block in `progress.md` (5.6) |
| changed | — | rolled up from children | git commits on the step branch (5.8) |
| history | — | dated lines | git, ledger files, item `## Decisions` and `## Evidence`, **new** `## History` block (5.8) |
| decisions | rulings in scope | dated | item `## Decisions` |

Genuinely new: the implementer's `summary` field, the step summary written
at close-out, the `## Attempts` and `## History` blocks, the reviewer's
`check` tag and `fault` field, and one more read-only git call in the view
(7.2).

### 5.3 Checks: hard and soft

A **hard** check is mechanical and has an exit code: the plan's full check,
`pinned_values_unplanned` empty, the saboteur's `checkout_untouched`,
`backlog-check`, `validate-plan`. A **soft** check is a judgment: a
reviewer's findings, a surviving mutant's weight, a summary's accuracy.

- A failing hard check always blocks. A reviewer's `approved` never
  overrides it; the reviewer writes `changes_requested` whenever the full
  check it ran did not end `EXIT=0`. [study; my call on the wording]
- Each finding carries `check: hard` or `check: soft` beside its `rule:`
  tag (6.5).
- Soft findings keep today's weight: `critical` or `important` still opens
  a fix round. Hard/soft adds a floor; it lowers nothing.

Where: `.claude/agents/reviewer.md` and `/step` section 4, whose
orchestrator reads the full check's exit before it accepts a verdict; the
branch review (`/step` section 5) returns the same `full_check`, `fault` and
`summary`. Mostly practice written down; the tag is new. [study]

### 5.4 Ladder and roll-up

Status is a rung, not pass/fail (TDAG's gated score). [study]

- **Task:** briefed → committed → check passes → review clean → merged.
- **Step or part:** planned → built (all tasks review clean) → branch review
  clean → merged (closed).
- **Idea (umbrella):** its children's rungs.

A parent shows the lowest rung among its live children, with a count ("3 of
5 review clean") (my call: the lowest rung is what blocks the parent).
Dropped and superseded units do not count. Rungs come from existing signals:
`Task N: complete` in `progress.md`, review verdicts in the ledger, item
`status`, the merge commit. The schema's existing statuses stay; rungs are
added to the view's data, not to item frontmatter.

### 5.5 The summary block (study revision 3)

The implementer's output contract gains `summary`: at most five lines, in a
fixed form:

~~~text
did: <what was built, in the plan's terms>
found: <what the code showed that the plan did not say>
differs: <where the work departs from the plan, or "none">
open: <what is left or doubtful, or "none">
safe: <economy, saboteur scope, pinned values touched, or "none">
~~~

It is required on every status, `BLOCKED` and `DONE_WITH_CONCERNS` included,
and fix waves write one too. The full report stays as it is. [study]

Writer rules, from the S18 trial (`docs/studies/2026-11-24-recursive-decomposition/trial/results.md`):
the blocks held no false facts, but two `open`/`safe` lines framed planned,
by-design behaviour as a defect, and one misled a sibling's brief (M5).
- `open:` lists only what the plan or a review leaves unresolved. Behaviour
  the plan asked for is never "open", however unusual.
- `did:` for a text-only task (skill, agent or doc text) states what the text
  now makes an agent do, not the names of the edits.

- The reviewer's check of the summary is **required before any sibling reads
  it** (the trial's M5 stop). A wrong line is a `check: soft` finding; a
  wrong `safe:` or `open:` line is `important`. The reviewed summary, with
  the reviewer's corrections applied, is the one siblings and views read. [trial]
- A `found:` line that names a gap in the task's own deliverable (something
  the task's text asks for that the commit does not do) is also a finding, at
  the severity of the gap, unless the plan defers it by name. The branch review reads every task's reviewed
  `found:` and `open:` lines and judges each: resolved, deferred (with where)
  or a finding.
- The next implementer reads the reviewed summaries of finished siblings
  first, then the brief, which is unchanged. Implementer N's note for N+1
  (8.2) reaches N+1 only after review N, and a failed check marks it `stale`.
- At close-out (`/step` section 6) the orchestrator writes a `## Summary` in
  `progress.md`: the step's own five lines, from its task summaries and the
  branch review. The human view of a step shows it. An idea shows its
  children's summaries, with no new text.

### 5.6 Attempts and fault (study revision 4)

`progress.md` gains an `## Attempts` block, one row per spawn that tried a
task:

`| task | try | kind | fault | prep | why |`

- `kind`: `first`, `fix`, `escalate` (a model tier up), `re-specify`,
  `split` (5.7).
- `fault` on a failed check: `input` (the plan or brief was wrong),
  `context` (an excerpt or the environment was missing or stale), `unit`
  (the work was wrong), or `—`. The reviewer proposes it in a new `fault`
  field of its contract; the orchestrator records it.
- `prep`: the read-ahead notes' fate, `used`, `stale`, `discarded` or
  empty (8.3). This replaces the previous draft's `prep` column on the cost
  table (section 3).
- `why`: one line.

A fix-round implementer reads its task's rows first: it sees what was tried
and why it failed. [study]

### 5.7 At the fix-round cap (study revision 7)

Today a task past three fix rounds stops the step, and the third round moves
up a model tier. At the cap the orchestrator may instead send the task back
once, as one of:

- **re-specify**: the planner rewrites the task's text in a plan revision,
  and a fresh implementer starts from it;
- **split**: the planner replaces the task with new tasks that take the next
  unused integers and run next; the old task is marked
  `Task N: superseded by M, K` in `progress.md`. Integers keep S17's
  `Task N: complete` reader working; the view treats `superseded` as a
  done-like rung (an additive change to `lib/view-ledger.mjs`).

Either is a plan revision, not a split proposal, so the S9 constraint holds.
The choice and its reason are written to the item's `## Decisions`, dated,
and to `## Attempts` and `## History`. One fallback per task; a second
failure at the cap stops the step (my call). Owner blocks still stop. This is
a `/step` section 4 text change. [study]

### 5.8 History: what changed and why

Nearly all of it is already recorded; the view joins it by unit id (7.2).

| Level | What changed | Why |
|---|---|---|
| task | its commit(s) on the step branch: files, lines | its summary (5.5); its review; its `## Attempts` rows |
| step | the branch's commits, rolled up from tasks; plan revisions | the step `## Summary`; item `## Decisions`; `## History` |
| idea | its children's merges | children's summaries; its own `## Decisions` and `## Evidence` |

The one new record is a `## History` block in `progress.md`: one dated line
per event that changes the plan's course, written by the orchestrator when it
acts:

~~~text
- 2026-11-24 14:05 T3 fix 2: fault context — Context lacked the ledger excerpt (review task-3-review.md)
- 2026-11-24 14:40 plan rev 2: T4 re-specified after the cap — R7 reading changed
- 2026-11-24 15:10 T5 prep discarded: pinned hash moved in T4's fix
~~~

Events: plan revision, fix round, escalation, re-specify or split, prep
discarded, catch-up, owner stop, report lost. The orchestrator commits each plan revision
on its own, the message saying why (the planner has no Bash). The ledger is committed only at close-out, so during a
step the view reads it from the step's worktree (as S17's in-flight reading
does); after the merge, from `main`.

**No new hook writes history (my call).** A hook sees a tool call, not a
reason, and every event above is already an orchestrator action that writes
a file; a PostToolUse hook would duplicate the lines without the why. The one
hook change is read-only: the SessionStart digest's line for an in-flight
step gains its last `## History` line, within the digest's 8 lines and the
hook's 10 s budget. It stays git-free, as `--summary` must: it reads the
ledger by path, from the item's `plan:` stem under the step's worktree
directory in `.worktrees/`, and prints nothing when the file is absent.

### 5.9 Testing

Ledger-reader tests: the three new blocks and `superseded` parsed; an old
ledger reads as today, cost table included. Roll-up: lowest rung, counts,
dropped and superseded excluded. Agent-text changes are checked by the first
step that runs them (section 10).

### 5.10 Order is a position (owner, 2026-11-24)

Ids never clash: a new step takes the next free `S` number. Order values can.
S18's rule gives children the parent's order + 1, + 2, …, so S9 (order 75)
would put its eight children on 76–83, where any step created meanwhile may
already sit (S19 was first given 76 and moved to 90 by hand). The owner's
direction: generate the value on creation from where the unit sits, so it
cannot clash. [owner]

- A child's `order:` is its position among its siblings: 1, 2, 3, … in
  dependency order, assigned at approval (`/step` 2.10). A top-level item
  keeps its integer `order:` as today.
- The queue key is derived, never stored: the chain of orders from the root,
  written `75.1`, `75.2`, …, `75.3.1` for a re-split grandchild. Sorting
  compares the chain number by number; equal chains fall back to id.
- One function computes the key (in `.claude/tools/lib/`) and every reader
  uses it: `backlog-render` (index and digest), `backlog-check`, the view's
  tree and the `/step` "later-ordered item" check.
- `backlog-check` errors on two siblings with the same `order:`, and on two
  top-level items with the same `order:` (S18's carried minor 2). It warns,
  not errors, on existing duplicates found when this lands, so `main` stays
  green; the step fixes any it finds.
- A child inherits its parent's place: `/step`'s refusal of a later-ordered
  item compares keys, so 75.3 is earlier than 90.
- This changes how children are numbered (`/step` 2.10), not the split rule
  or the proposal format (section 11). It must merge before S9's split is
  approved, or S9's children are numbered the old way; if they already were,
  the step renumbers them to positions in the same commit and says so.

### 5.11 Fix rounds are part of the unit (owner, 2026-11-24)

A fix round or fix wave is the same unit finishing its work, not a unit of its
own. [owner] A human reader wants the end result; the agent still needs the
why.
- The fix's implementer writes a summary (5.5) for each task it corrects, and
  that replaces the task's summary in the human view; the step's `## Summary`
  is written after the last fix. So S18's task 9 would read "closes the parent
  and every ancestor whose children are all closed", with no fix-wave node.
- History (5.8) keeps one collapsed line per fix: "corrected after branch
  review: <what>", opening the fix brief, report and review.
- Ledger files are unchanged (`fix-wave-N-*.md` stay). The view never shows a
  fix wave as a node; a fix's commits count under the tasks it touched (by the
  files it names, or the step when it cannot tell).
- Attempts (5.6) still count fix rounds, so the measurement is not lost.

### 5.12 Deferred records (owner, 2026-11-24)

Deferred and carried findings are scattered today: about 70 lines across six
ledgers, none visible on the page. The owner wants them kept in check and
related ones seen together. [owner]
- A deferred finding becomes a record under `## Deferred` on the item that
  found it, id `<item>-D<n>` (e.g. `S18-D2`), never reused. One line plus
  fields: what it is; `from:` the review or ledger file; `touches:` paths
  and spec sections; `rule:` if one applies; `state:` open | taken by
  <item> | dismissed (<reason>), dated.
- `/step` close-out writes them from the branch review's minors and the
  carried list in `progress.md`, in the close-out commit.
- The planner of a step is handed the open records whose `touches:` share a
  path prefix or spec section with its plan's files, and records for each
  "taken" (with the task) or "left" (with a reason) in the plan. Taking one
  sets its `state:` in the step's close-out commit.
- `backlog-check` warns on an open record that three closed steps touching
  its paths have left, and errors on a malformed record or a dangling
  `taken by`.
- Grouping is exact: shared path prefix, spec section or rule id. Grouping by
  meaning is later, if exact grouping misses (section 12).
- Back-fill (my call): one task converts the carried and deferred lines of the
  existing ledgers into records on their items, marking each "from back-fill";
  lines it cannot place are listed in the step's report, not guessed.

## 6. The unit's rules

### 6.1 Where rules live

A unit's rules are the clauses its work must hold. They live in the spec,
which the owner approves. [study; owner] Each work section may end with one
`#### Rules` block for that section only, so a child step that claims a
section also claims its rules, and traces only those.

A rules block is a level-4 heading on purpose: the S18 split validator treats
`## N.` and `### N.M` headings as coverage units, and rules must not become
units.

A spec with rules gains a header line `**Stages:** <stage>, <stage>, …`, the
lifecycle the rules sit on, in order (for example `plan, approve, run,
catch-up, merge, close`). The flow view (7.3) draws it.

### 6.2 A rule's fields

~~~markdown
#### Rules
Group: two lanes run at once only as one economy lane beside one other, and main gets only checked trees.

- **R1 One economy lane** · stage: run · [call]
  - When: two child steps of one umbrella are in flight (§8.6)
  - Never: both touch economy or saboteur scope (study: speculation-and-lanes)
  - Says: "At most one lane at a time touches economy or saboteur scope."
- **R2 Catch-up before merge** · stage: catch-up · [call]
  - When: a lane merges and main has moved since the lane was cut (§8.7)
  - Must: merge main into the lane, re-measure every pinned value, regenerate the index and pass the full check on the merged tree (§8.7)
  - Unless: main has not moved since the cut (§8.7)
  - Says: "A lane never merges a tree that was not checked on top of the current main."
~~~

- **Id.** `R<n>`, one append-only sequence per spec (my call). A rule that
  no longer holds is retired (struck through, dated, with a reason), never
  deleted or renumbered.
- **Short name** (two to five words); **stage** (a header stage, or
  `always`); **provenance**: `[owner]`, `[call]`, or `[builder]`.
- **Clauses.** `When`, `Must`, `Never`, `Unless`; at least one Must or
  Never; each ends with its source tag (`§8.7`, `owner 2026-11-24`,
  `study: …`).
- **Says.** The spec's own sentence, quoted exactly; it must appear in the
  prose (6.6), so a rule cannot drift from its section unnoticed. The owner
  asked for this in place of a separate "As written" view. [owner]

**Quantifiers (my call).** Every clause names its set: "every ancestor whose
children are all closed", not "the parent". The blind S18 layer restated
three gaps only an explicit set would have shown (study mark M4: 0 of 3).

A rules block is a group; its `Group:` line is the summary shown when the
group is collapsed, and its name is its section's title.

### 6.3 Rules are hard or soft checks

A rule whose truth a tool can decide (a `validate-plan` or `backlog-check`
finding) is a hard check of the unit that cites it; any other rule is soft,
checked by the reviewer (5.3). The trace (6.4) is how a task inherits rules.

### 6.4 The plan's trace and readings

When the plan's spec has rules, the plan header gains, before `### Context`:

- `### Rule trace`: `| Task | Rules |`, one row per task, ids written out
  (no ranges).
- `### Readings`: one line per point where the planner reads or departs
  from a rule: `- R12 reading: …`, `- R28 ruling: …` (a departure, with its
  reason), `- R9 no task: …` (with the reason).

Rulings are shown at the plan stop (`/step` section 3); see section 14 for
which ones stop the step. The spec changes only when the owner says so.

### 6.5 Reviewers tag findings

Each finding in a task, branch or fix-wave review carries `rule:` (an id, or
`none`) and `check:` (5.3). The reviewer also checks its task's trace row
is true: a cited rule the diff does not build is a finding. The study's trace
passed while wrong in three places; only a reader catches that.

### 6.6 validate-plan checks

All run only when the spec has at least one rules block.

On a spec (`validate-plan.mjs --rules <spec>`, before approval):
`rule-format`, `rule-stage`, `rule-id` (unique; retired keeps its id),
`rule-quote` (Says appears in the prose outside rules blocks and fences).

On a plan: `trace-missing`, `trace-task` (every task has a row naming at
least one rule), `trace-unknown` (every cited id exists and is live),
`trace-untraced` (every live rule in scope is cited or has a `no task`
reading), `reading-id`. In scope means all rules, or, for a child step, the
rules under the sections its part covers. A child's Covers is prose today, so
the check needs a parseable source: the parent's `split:` proposal and the
part number, or a new optional `covers:` item field (additive). [builder],
one of the two.

These prove the trace complete, not true; 6.5 covers truth.

### 6.7 Who writes what

| Who | Writes | When |
|---|---|---|
| Spec author (main session, `superpowers:brainstorming`) | Rules blocks, Stages line; runs `--rules` | Writing the spec |
| Owner | Approves the spec, rules included, in plain language | At approval; again when a ruling should change a rule |
| Planner | Rule trace and Readings | In the plan |
| Reviewer | `rule:` and `check:` tags; trace-truth findings | Each review |

Authoring guidance goes in a `.claude/rules/` file; the planner and reviewer
files gain their duties, worded "when the spec has rules".

### 6.8 Compatibility and testing

A spec without rules, and every plan whose spec has none, validate exactly as
today. This spec carries no rules: the format is what is being approved (my
call). The first spec written after this section merges is the first to carry
them. Tests: fixture specs and plans passing and failing each check of 6.6; a
plan whose spec has no rules; a child scoped by Covers; a retired rule.

## 7. Views of units

### 7.1 Source and nodes

The S17 tree already shows criteria, steps, parts, outline tasks and plan
tasks. Every such node gets the unit pane (7.2); an approved part and its
child step are one unit, one pane (5.1). Rules appear under units whose spec
has them.

- A new source type `unit-record` reads, per unit, the fields of 5.2 from
  the item, the plan, the ledger (the step worktree's while in flight, else
  `main`'s) and git.
- A new source type `spec-rules` yields one `rules` node under each step
  whose spec has rules, `rule-group` nodes, and `rule` nodes; for a child
  step, only its Covers sections. `schema.json` declares the kinds, a
  `retired` status and the edges, additively.
- Old steps and ledgers show what they show today, plus the fields readable.

All views are read-only, in S17's look, and stay current the way S17 does.

### 7.2 The unit pane

Selecting any unit (idea, step, part, task) shows, top to bottom:

1. **Name** and **why** (one line).
2. **Summary**: assembled, not the summaries alone. The trial answered 2.5 of
   10 owner questions from summaries alone; the misses were owner rulings,
   review findings and pointers to deferred spec sections. So the pane shows
   the reviewed five lines of 5.5 (a step's `## Summary`; an idea's children's
   summaries, one line each), then the item's `## Decisions` that concern this
   unit, then open review findings and carried minors (which override a
   summary's `open:`/`safe:` lines), then the step's open questions with the
   spec sections they point to. [trial]
3. **Ladder**: the rungs of 5.4, the current one marked; for a parent, the
   count per rung.
4. **Changed**: files and lines, rolled up from children; for a task, its
   commit(s); each line opens the commit's file list.
5. **Safe?** one line: hard checks (pass / fail / not run), open findings by
   severity, economy or saboteur scope touched, unplanned pinned values.
6. **History**: dated lines, newest first, merged from `## History`,
   `## Attempts`, plan commits, item `## Decisions` and `## Evidence`;
   each opens its source file.
7. Links to the agent view: the brief, report, reviews, plan section. One
   click from the human path to the agent path, by the same id.

"Changed" needs one more read-only git call in
`.claude/tools/backlog-view/git.mjs`: `git log --format=… --numstat
<base>..<tip>` over the step branch (or the merge's first-parent range once
merged). Its header comment, which lists the file's only git calls, is
updated. Missing data shows as "not recorded", never as a pass.

### 7.3 The rules pane

The `rules` node's pane has three tabs; they complement each other, and the
owner does not pick one. There is no "As written" view. [owner]
- **Rules** (default): groups collapsed with their summary lines; opened, id,
  short name, provenance badge. A rule's pane: clauses as labelled rows with
  source tags linking to the spec; the Says sentence, set apart; its stage,
  tracing tasks, Readings, and findings with severity and `check:`.
- **Flow:** the Stages line as boxes, each rule a pin on its stage's box;
  `always` rules in one band under all boxes, "always holds".
- **Trace:** rows are tasks, columns groups, cells the rule ids traced; each
  rule shows its task and finding counts; a rule with no task and no
  `no task` reading is marked. Before a plan exists, rules only.

### 7.4 Testing

Tree-builder tests on fixtures: a step with rules, a child scoped by Covers,
a retired rule, a step without rules (the S17 agreement test passes). Unit
pane data (ladder, roll-up, safe?, changed, history merge order) from pure
functions with unit tests, on an old ledger and a new one. The git call is
tested on a fixture repository. The page keeps S17's no-writes test.

### 7.5 The deferred view, and fix rounds in the tree

- A **Deferred** node at the top of the tree lists open records (5.12) grouped
  by shared path prefix, then spec section, then rule; a record in several
  groups shows in each, marked. Selecting one shows its fields, the item that
  found it and the steps that left it. Each item's pane shows its own records.
- Fix waves are not nodes (5.11); their commits and summaries fold into the
  tasks they touched, and the step's History shows one line per fix.
- Children sort by the derived key of 5.10, and the pane shows it (`75.3`).

## 8. Start the next unit before the current check ends

### 8.1 One mechanism, two settings

Waiting on a check is the pipeline's idle time. Both settings start a later
unit while an earlier unit's check runs, and both keep one rule: nothing
reaches `main`, or edits the step worktree, before the check it waits on
passes.

| Setting | Units | Starts | Writes ahead? |
|---|---|---|---|
| Read ahead (8.2–8.3) | task N+1 while task N is reviewed | implementer N's note, no new spawn | no |
| Lanes (8.4–8.8) | two sibling parts of one split | two `/step` sessions | yes, each in its own worktree, checked again at catch-up |

They are separate subsections so lanes can merge before S9's pair while read
ahead lands later (section 11).

### 8.2 Read ahead

A read-only preparer agent was planned here and was replaced on 2026-11-25
(owner, after the review `docs/studies/2026-11-25-s20-review/study.md`) by a
note from implementer N: the agent that holds the context writes it at no
read cost (context-reuse study, proposal 9).

When task N+1 depends on task N (its `**Interfaces:**` consume what N
produces, or its `**Files:**` share a path with N's), implementer N writes
`task-<N+1>-prep.md` in the ledger after its commit: a first line
`as of <short sha>`, then at most 15 lines
`- <name or fact> — <path>:<line> — <what it is now>`. The note holds facts
N+1 needs, as they stand at N's commit; no advice, no plan text. Otherwise
there is no note.

No note is written when task N or N+1 is in saboteur scope (`ledger*`, Spark
metering, state hash): their fix rounds re-pin values most often. [study]

Reviewer N checks every line of the note against the commit, with the
summary (5.5); a wrong line is a `note` finding. Implementer N+1 gets the
note only after review N returns, and is told it was written before review N.

(my call) `/step`'s allowed tools leave `SendMessage` out by choice, and a
held implementer would be cold after a review anyway; so the note travels as
a file and implementer N+1 starts fresh.

**Planner context pack** (owner, 2026-11-25, review D7). For a child step,
`/step` runs `context-pack.mjs` before it spawns the planner and passes
`.superpowers/sdd/context-packs/<id>.md`. The pack holds the part, the
item's and the parent's decisions, the covered and the Constraints sections
pasted whole, every other section's heading, the proposal's Context, and each
closed sibling's step summary and files. The planner reads it first.
`planner.md` lists every `validate-plan` rule, so no planner reads validator
code.

### 8.3 When notes are discarded

The fate of the note goes in the `prep` column of `## Attempts` (5.6), on
task N+1's try-1 row (kind `first`); the cell is empty when there was no
note.
- Review N approved with no fix round and no finding against the note or the
  summary: `used`.
- A fix round on N, or a reviewer finding against the note or task N's
  summary: `stale`. Implementer N+1 still gets the note, with the N..N'
  range of the fix commits, and re-reads what the fix touched.
- The fix changes a value under the plan's pinned values (the fix's
  `pinned_values_changed` is not empty), or the plan is revised (5.7 or the
  amendment below) before N+1 starts: `discarded`. N+1 starts without it,
  and a History line `prep discarded` records why.

The reviewer of task N returns `amend`, naming each later task whose text
its reviewed summary contradicts. When review N passes with `amend` not
`none`, the orchestrator asks the planner to amend those tasks before N+1
starts (study revision 6; a plan revision, so a waiting note is discarded). A
task already complete is never amended. (my call: taken now, since the
summary makes the contradiction visible at no extra cost.)

### 8.4 Lanes: admitting a pair

Two child steps of one umbrella run at once only when the owner names the
pair at split approval. `/step` section 2 then writes `parallel: <reason>`
on both children's items in the approval commit, so it is on `main` before
either lane starts. `backlog-rules.mjs` exempts umbrellas only, so each child
needs its own line. The reason names the pair, the files they share and the
merge order. The proposal format does not change (section 11).

An umbrella approved before this section merged (S9 most likely): one commit
on `main`, with the owner's yes, adds `parallel:` to both children before
the second lane starts. A one-off for umbrellas approved before 8.4 existed.

### 8.5 Worktrees and builds

One worktree per child, each cut from a `main` that holds all its
dependencies; one cargo target directory per worktree. Before the first pair
that builds Rust, two concurrent full checks are measured once (time, peak
memory). If they do not fit, a lock around the full check serializes only the
builds. [study]

### 8.6 Lane rules

At most one lane at a time touches economy or saboteur scope. [study] The part
that holds a paid run runs alone, and no lane builds while a paid run is live.
Each lane's plan names any persona or context cap rise it needs
(`.claude/rules/prompts.md`). "I don't mind the persona cap problem. I am
aware it needs to grow with the project." [owner] So a named rise is normal;
an overrun no plan named, found at catch-up, is a stop.

### 8.7 Catch-up before merge

A lane never merges a tree that was not checked on top of the current main.
Before `/step` section 7, when `main` has moved since the lane was cut:
1. merge `main` into the lane (section 14: not a rebase, so recorded ranges
   and the kept branch stay valid);
2. re-measure every pinned value (golden hash, schema version, bindings,
   prompt caps); regenerate generated files, never resolve them by hand;
3. regenerate `.claude/backlog.md` in the catch-up commit (option A; B is
   the owner's, section 12);
4. run the full check;
5. a scoped reviewer checks the catch-up diff (sonnet if only pins moved, opus
   if economy code moved), given the other lane's step summary (5.5) as input
   (study revision 8; lanes still never talk while running);
6. re-run the saboteur if the catch-up touched its scope;
7. go to `/step` section 7. If `main` moved again meanwhile, repeat from 1.

Each catch-up is a `## History` line. Merge order: dependency order, then the
economy lane first. [study]

### 8.8 Two in flight, and the S9 pilot

Each lane runs in its own `/step` session at the repo root (my call).
`/step` section 1 already admits a second item when it has `parallel:`, and keeps
refusing a second session on the same id; its section 7 checks that the catch-up
base is `main`'s tip before it merges. The umbrella's unit pane (7.2) shows
both lanes' ladders side by side; stops that need the owner are presented
together when both lanes wait.

"I will try with S9." [owner] If S9's approved split has the study's
first-wave pair, P1 Places ∥ P2 Homes and lodging, that pair is the pilot,
with P2 (economy) merged first; otherwise the first approved pair that meets
8.6. Its marks are in 10.1.

### 8.9 Testing

`backlog-rules` fixtures: two children with `parallel:` admitted, one
without refused. The `/step` text for both settings is checked by the first
runs (10.1), not by tests.

## 9. Settings and hooks

### 9.1 The auto-mode description

The global `autoMode.environment` in `~/.claude/settings.json` describes
another repository, not agent-world (read 2026-11-24). The owner uses auto
mode here, so its classifier is told the wrong trusted repo and paths.

Whether a project-level `autoMode.environment` is honoured is unverified
(section 14: an owner check).
- If it is: agent-world's description goes in the project file (the builder
  says which and why), and the owner is offered a diff moving the other
  project's text into that project's own file.
- If not: the owner gets a proposed global text correct for every project.

The step never edits the global file, and no committed file copies its text.

### 9.2 The search gate

The global `~/.claude/hooks/fff-bash-gate` reads only the first token of a
command, so `cd x && grep …` passes (seen 2026-11-24). The fix checks every
segment, split the way `lib/paid-run.mjs` splits (`&&`, `||`, `;`, `|`,
newlines), keeping the git and gh exemption per segment. Delivered as a
proposed diff with its test cases, for the owner to apply.

### 9.3 No cargo in a live run's worktree

Nothing enforces this CLAUDE.md rule today. A new project PreToolUse hook on
Bash reads the live-run marker (`run-marker.mjs where`) and denies a command
with a `cargo` segment whose working directory (the hook's cwd, or a `cd`
before it) is inside the run's worktree, reusing `lib/paid-run.mjs`'s
splitter. An unreadable marker, or one whose pid is not running, gives `ask`
(my call). Its blind spots are the paid-run gate's: variable indirection, and
a script written then run. It lives in `.claude/hooks/` and
`.claude/settings.json`, so it lands in a step commit.

### 9.4 Testing

The cargo hook: `cd <run worktree> && cargo test` denied; cargo elsewhere
allowed; no marker, allowed; a bad marker, ask; a dead pid, ask. The
search-gate diff carries its own cases. 9.1 is settled by the owner's check,
recorded as evidence.

## 10. Measurement, inside the build

### 10.1 What each /step records

The guesses are tested by the steps that use them. [owner] From the first
`/step` after this section merges, descriptive, no thresholds:

- **Cost and cache:** actions per model turn per agent type; cache re-writes
  after gaps, by cause (the batching and cache studies' methods).
- **The orchestrator (S32):** from its own session transcript, wait-only turns
  (turns that do nothing but wait, a `Poll` or a `spawn-wait` run, with the tokens they re-read), returns
  (agent hand-backs and their tokens), printed tokens, advisor calls with the
  context of each, context at start and at close, and unattributed growth (what
  the context gained beyond returns, printed output and owner text). Limits of
  these figures, not thresholds: a task notification that arrives as a user
  entry is not counted as a return (it reads as owner text), and an advisor
  block that never ran still counts as a call.
- **The unit (from the study's trial marks):**
  - summary errors: reviewer findings against summaries, a wrong `safe:`
    line counted on its own;
  - summary cost: summary tokens as a share of step tokens;
  - agent quality (the owner's constraint): `concerns` naming missing
    context and `fault: context` rows per task, against earlier ledgers;
  - attempts per task by kind, with fault sources;
  - the owner's yes or no, asked in the `/step` report: "could you follow this step from the backlog view as it is now (its ladder, changes, safe line and history)?"
- **Read ahead:** first-pass clean per task; implementer N+1's time to its
  first commit against past rates; waste (tokens of stale or discarded notes,
  as a share of step tokens; the study's bar was 10%).
- **Lanes (the S9 pilot):** wall clock against the lanes' summed durations;
  catch-up cost and conflicts; collision fixes after merge; 8.5's measurement;
  the owner's answer to "can I track two lanes?".
- **Rules:** share of findings with a rule id; untraced rules; rulings.
- **Text in force:** the commit of the agent text (S19's rules merged at
  e5aae29), so a change in the numbers ties to a change in the text.

Acceptance for 5.5 and 7.2 (the trial's re-run, inside the build): the child
step that builds them re-runs the S18 trial on S19 with the writer rules, the
same ten-question form and an assembled pane. It passes at 7 of 10 answered,
no misleading `open`/`safe` line, and no loss in the M5 brief comparison,
judged by a reviewer who did not build the briefs. Failing, 5.5 stays
reviewer-gated and the pane's summary row is hidden until fixed. [trial]

### 10.2 Where it goes

A `## Measures` block in `progress.md`, and one `## Evidence` line on the
item. S19's pending measure (actions per turn and re-writes on S9's first
child) is the first entry.

### 10.3 The tool

The studies' scripts (the batching study's appendix;
`docs/studies/2026-11-24-cache-health/scripts/`) become one read-only tool,
`.claude/tools/step-measures.mjs`. It takes a step's time window and the
ledger, and prints numbers only, never transcript content: per-turn usage
from the subagents' and the orchestrator's transcripts, and counts from `## Attempts` and the
reviews. It also settles the batching study's open question on "0 logged"
scripts, by checking whether those scripts called `edit`, `write` or
`file`. Tests run on fixture transcripts and ledgers.

## 11. Order, and S9

S9 waits in another session for its split approval. This spec does not touch
S9's item, worktree or proposal.

- **Nothing here changes the split rule or the proposal format** until S9's
  split-pilot marks are recorded. So `parallel:` is written at approval (8.4),
  and the cap fallback's split is a plan revision (5.7). The study's revision
  10 (named bindings for every child of a split) waits (section 12).
- **The rules key on "the spec has rules".** S9's spec (2026-11-08) has none,
  so its children's plans and validation are unchanged. Sections 6 and 7 may
  merge while S9 runs.
- **Section 5's ledger blocks are additive.** S9's children may run with or
  without them; the view reads both.
- **8.4 to 8.8 merge before S9's first lane pair starts.** S9's children that
  run before then run in series, as today.
- **Read ahead is not piloted on a lane pair**, so the marks do not mix.
- **Section 10 comes early**, so S9's children are measured. Section 9 is
  independent; its global parts wait for the owner.

Suggested order (the planner decides): **5.10 first and alone, before S9's
split is approved** (it changes how S9's children are numbered); then 10, 5
(including 5.11, 5.12) and 8.4–8.8; then 9; then 8.1–8.3; then 6; then 7.

Order against S9 (my call, 2026-11-24; the owner approved the spec without
choosing): this work runs alongside S9 with an S19-style `parallel:` reason,
"pipeline tooling and text only; no file S9 touches", inherited by its
children. S9's own one-off `parallel:` for its first lane pair is committed
by the S9 session.

## 12. Study options not yet taken

Nothing useful is dropped. "Later" means a later step, not this spec.

| Option | Study | Where |
|---|---|---|
| Edit speculation in a second worktree | speculation | Later: if 10.1 shows first-pass clean at about 0.8 or better and a saving worth the cold builds |
| Speculation only on tooling steps | speculation | Later, with edit speculation |
| Per-lane persona budget | speculation | 8.6, as cap rises each plan names |
| Serialized full checks (build lock) | speculation | 8.5, only if the measurement needs it |
| Index regenerated only on main (option B) | speculation | Owner's; changes a CLAUDE.md rule |
| Explicit-quantifier pass, blind on another step | logic layer | 6.2 makes it an authoring rule; later, a blind test with marks fixed first |
| Rule ids in the plan | logic layer | Section 4: dropped |
| Hooks that enforce the batching rules | batching | Later, if 10.1 shows the rules ignored |
| Sandbox auto-allow with a cargo trial | batching | Later |
| Owner's between-task prompt queue | batching | Declined by the owner |
| "0 logged" scripts question | batching | 10.3 |
| Warm resume (`SendMessage` in `/step`) | cache | Owner's open question on S19 |
| Idle compaction before the 1-hour cache expires | cache | Later, once its timing is confirmed |
| 1-hour subagent cache | cache | Rejected: a measured net loss |
| Stable prefix | cache | Already met |
| Offline overview trial | recursive | Replaced by 10.1's in-build marks [owner] |
| Failure checklist in reviewer briefs (rev 9) | recursive | Later, from `## Attempts` rows; measured |
| Named bindings and part summaries for split children (rev 10) | recursive | After S9's pilot marks |
| Grouping deferred records by meaning | owner, 5.12 | Later, if exact grouping misses |
| Whole-step stepwise planning; LLM queries of sibling records; a skill library | recursive | Not taken (study §4) |

## 13. Left to the builder

- The exact markdown of rules blocks, the trace, and the `## Attempts`,
  `## History` and `## Summary` blocks, within 5.5 to 5.8 and 6.2 to 6.4, as
  long as a parser reads them without guessing.
- The page's look for the unit pane and the three rules views, within 7.2 and
  7.3 and S17's style: plain HTML, CSS and inline SVG, no libraries.
- The exact form of the `rule:`, `check:` and `fault` fields in review
  files.
- The note's line form (decided in S28: §8.2).
- Whether the build lock of 8.5 is needed, from the measurement.
- Wording of all agent and skill text.

## Not work

For a split's Coverage: §1 Intent, §2 Goals, §3 Constraints, §4 Approaches,
§11 Order and S9 (guidance to the planner and the orchestrator), §12 Study
options not yet taken, §13 Left to the builder, §14 Builder check answers.

## 14. Builder check answers (2026-11-24, my calls unless marked)

A fresh builder read this spec before the owner. Its questions, and the answers:
- **Planner rulings (6.4) (my call).** A ruling that departs from an `[owner]` rule stops the step for the owner, as `/step` section 3 already stops on a spec's "decided" line. Other rulings are written to the item's Decisions and reported at the end; they do not stop the step.
- **The autoMode trial (9.1) (my call).** An agent cannot switch auto mode on or watch its classifier, so the trial is an owner check, not a task: the step writes the candidate project-level setting and a two-line procedure, and stops for the owner to try it in their own session. 9.2 and 9.3 do not wait on it.
- **Catch-up (8.7) (my call).** Catch-up merges `main` into the lane instead of rebasing, so recorded commit ranges, review packages and the kept branch stay valid. Then the lane's checks re-run.
- **Order against S9.** Recorded under section 11 (my call; the owner approved the spec on 2026-11-24 without choosing).

Second builder check (2026-11-24, after the unit revision and the S18 trial):

- **A pinned value that moves only because catch-up merged `main` (8.7)** (my
  call): the lane's planner amends the plan's "Pinned values" as a plan
  revision, with a `## History` line naming the merge that moved it; the
  scoped reviewer is told the expected new value. If the value is an economy
  value (golden hash, economy constants, persona or prompt caps), the step
  stops for the owner before the lane merges. Economy integrity outranks speed.
- **"Economy lane first" (8.7)** (my call): a tie-break when both lanes are
  ready together, not a wait. A lane that finishes first catches up and merges;
  the other then catches up against it as usual. No waiting state, no
  cross-session signal.
- **The 10.1 acceptance re-run fails** (my call): the child step still merges,
  with the pane's summary row hidden and the reviewer gate kept; the note for
  N+1 stays, since a failed check already marks it `stale`. The
  failure is recorded on the item as evidence, and a fix goes to a later step.
- **Order against S9, and who commits S9's one-off `parallel:`**: recorded
  under section 11 (my call, 2026-11-24; the owner may override). The lane
  pilot is planned against "the first eligible pair", not named parts.
