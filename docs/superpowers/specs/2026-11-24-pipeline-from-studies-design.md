# Pipeline from the studies — design

**Date:** 2026-11-24 · **Status:** draft for owner approval · **Delivers through:** `/step`, as one new step the planner is expected to split (S18) · **Builds on:** S17 (backlog view), S18 (split during planning), S19 (batching and cache health) · **Evidence:** `docs/studies/2026-11-24-logic-layer-plans/`, `docs/studies/2026-11-24-speculation-and-lanes/`, `docs/studies/2026-11-24-command-batching/study.md`, `docs/studies/2026-11-24-cache-health/study.md` · **Marks:** [owner] decided by the owner; (my call) the spec author's call; [study] a study finding the owner read but did not decide

## 1. Intent

Four studies ran on 2026-11-24. Each found something worth building or trying.
The owner's words: "everything we've discussed, even the studies, that's their
purpose, to build or try something new, not to discard them if we find
something useful." [owner]

This spec turns their useful results into one design. Each of sections 5 to
10 is one responsibility, so the planner can give each to its own child step.

## 2. Goals, non-goals, anti-goals

**Goals**
- G1 The owner reads a step's rules as pictures in the backlog view, not as a
  wall of text. [owner]
- G2 The owner never writes rules by hand. The spec author writes them; the
  owner approves them in plain language; the planner traces them. [owner]
- G3 Review findings point at the rule they concern, so gaps in a rule show up.
- G4 The next task's implementer starts from notes read during the current
  review, and nothing is edited before that review passes.
- G5 Two child steps of one split can run at once, and `main` only ever receives
  a tree that passed the full check as merged.
- G6 The auto-mode description, the search gate and the live-run build rule
  are made correct, without breaking other projects that share global files.
- G7 Every later `/step` records the numbers the studies used, so they get
  re-checked.

**Non-goals**
- Edit speculation (a second worktree that edits ahead). Section 12.
- Lanes for steps that are not children of one split.
- Editing rules, plans or items from the page. The view stays read-only (S17).
- `SendMessage` in `/step`'s allowed-tools. Section 7.2 does not need it. It
  stays the owner's open question on S19.
- A between-task prompt queue. The owner declined it. [owner]

**Anti-goals**
- Rules that restate the spec with its gaps hidden. A rule names its set
  ("every ancestor", not "the parent").
- A trace that passes by citing ids nobody built.
- Any change that makes an old spec or plan invalid.
- Any change to a global file (`~/.claude/`) inside a step commit.

## 3. Constraints

- Tooling only: dependency-free Node in `.claude/tools/`, tests in
  `.claude/tools/tests/*.test.mjs`; agent and skill text in `.claude/`.
- Changes to `validate-plan`, `plan-rules`, `split-rules`, `backlog-rules` and
  the view are additive. Existing plans, proposals, items and tests pass
  unedited.
- The planner writes only plans and ledgers (write guard). It cannot edit a
  spec, so it cannot edit rules.
- The view reads only through the S17 allowlist (`lib/view-paths.mjs`).
- Global files (`~/.claude/settings.json`, `~/.claude/hooks/*`) are the owner's.
  A step may propose a change to them, as a diff the owner applies.

## 4. Approaches

1. **One spec, split into child steps (chosen, my call).** One design keeps the
   order between the parts visible (section 11). The S18 split gives each part
   its own plan and branch.
2. **Four separate specs, one per study.** Simpler to approve one at a time,
   but the parts depend on each other: the view needs the format; the
   measures serve all the others; lanes and S9 must be ordered. Dropped.
3. **Rule ids in the plan, not the spec.** The study weighed both. Plan-owned
   ids do not survive a split or a replan, and they cannot be checked against
   what the owner approved. Dropped; the plan keeps a readings list instead
   (5.4).

## 5. Logic layer format

### 5.1 Where rules live

Rules live in the spec, which the owner approves. [study; owner] Each work
section of a spec may end with one `#### Rules` block. The block holds the
rules for that section only. So a split part that claims a section also
claims its rules, and a child step traces only the rules of its own Covers.

A rules block is a level-4 heading on purpose. The S18 split validator treats
`## N.` and `### N.M` headings as coverage units; rules must not become units.

The spec header gains one line when the spec has rules:
`**Stages:** <stage>, <stage>, …`, the lifecycle the rules sit on, in order
(for example `plan, approve, run, catch-up, merge, close`). The flow view
(6.3) draws these.

### 5.2 A rule's fields

Each rule is one list item, with clause lines under it:

~~~markdown
#### Rules
Group: two lanes run at once only as one economy lane beside one other, and main gets only checked trees.

- **R1 One economy lane** · stage: run · [call]
  - When: two child steps of one umbrella are in flight (§8.3)
  - Never: both touch economy or saboteur scope (study: speculation-and-lanes)
  - Says: "At most one lane at a time touches economy or saboteur scope."
- **R2 Catch-up before merge** · stage: catch-up · [call]
  - When: a lane merges and main has moved since the lane was cut (§8.4)
  - Must: rebase, re-measure every pinned value, regenerate the index and pass the full check on the rebased tree (§8.4)
  - Unless: main has not moved since the cut (§8.4)
  - Says: "A lane never merges a tree that was not checked on top of the current main."
~~~

The fields:
- **Id.** `R<n>`, unique in the spec, append-only. A rule that no longer holds
  is retired (struck through, with a date and a reason), never deleted and
  never renumbered. Ids are never reused. (my call: one sequence per spec, so
  a finding's `R7` means one thing across every child step.)
- **Short name.** Two to five words. The view's tree shows it.
- **Stage.** One of the header's stages, or `always` for a rule that holds at
  every stage (the flow's "always holds" band).
- **Provenance.** `[owner]` (the owner decided it), `[call]` (the spec
  author's call), or `[builder]` (left to the builder within stated bounds).
- **Clauses.** `When`, `Must`, `Never`, `Unless`. At least one Must or Never.
  Each clause ends with its source tag: a section (`§8.4`), an owner decision
  (`owner 2026-11-24`), or a study (`study: speculation-and-lanes`).
- **Says.** The original sentence from the spec's prose, quoted exactly. The
  rule pane shows it under the clauses. The owner asked for this in place of
  a separate "As written" view. [owner] Because the quote must appear in the
  prose (5.6), a rule cannot drift from its section without a finding.

**Quantifiers (my call).** Every clause names its set: "every ancestor whose
children are all closed", not "the parent"; "each part and every outline task
under it", not "dropped ones". The blind S18 layer restated three gaps that
only an explicit set would have shown (study mark M4: 0 of 3).

### 5.3 Groups and stages

A rules block is a group. Its `Group:` line is a one-line summary the view
shows when the group is collapsed. The group's name is its section's title.
Stages come from the header line (5.1).

### 5.4 The plan's trace and readings

When the plan's spec has rules, the plan header gains two parts, before
`### Context`:

- `### Rule trace`: a table `| Task | Rules |`, one row per task, rule ids
  written out (no ranges; the view needs each id).
- `### Readings`: one line per point where the planner reads or departs from
  a rule. Each line starts with the rule id and a kind:
  `- R12 reading: …` (an implicit point made explicit),
  `- R28 ruling: …` (the planner departs from the rule, with its reason),
  `- R9 no task: …` (the rule needs no task in this plan, with the reason).

A `ruling` is shown to the owner at the plan stop (`/step` section 3), as
other planner decisions are. The spec changes only when the owner says so.
(my call: S18's plan-header rulings would have fitted this list.)

### 5.5 Reviewers tag findings

Each finding in a task review, branch review or fix-wave review carries a
`rule:` tag: a rule id, or `none` (test, process and style findings mostly
are). The reviewer also checks that its task's trace row is true: a cited
rule the diff does not build is a finding. The study's trace passed while
wrong in three places; only a reader catches that.

### 5.6 validate-plan checks

All checks run only when the spec has at least one rules block.

On a spec (`validate-plan.mjs --rules <spec>`, run by the spec author before
the owner approves):
- `rule-format`: id, short name, stage, provenance, at least one Must or
  Never, a source tag on every clause, one Says line.
- `rule-stage`: the stage is in the header's Stages line, or `always`.
- `rule-id`: ids are unique; a retired rule keeps its id.
- `rule-quote`: the Says text appears in the spec's prose outside rules
  blocks and fences, with whitespace normalised.

On a plan (the usual `validate-plan.mjs <plan>`):
- `trace-missing`: the plan has no Rule trace although its spec has rules.
- `trace-task`: every task has a row, and every row names at least one rule.
- `trace-unknown`: every cited id exists in the spec and is not retired.
- `trace-untraced`: every live rule in scope is cited by a task or has a
  `no task` reading. In scope means all rules, or, for a child step (its item
  has `parent:`), the rules under the sections its part covers. Today a
  child's Covers is prose in its item body, so the check needs a parseable
  source: either the parent's `split:` proposal and the part number, or a new
  optional `covers:` field on the item (an additive `backlog-rules` change).
  [builder], one of the two.
- `reading-id`: every Readings line names an existing rule.

These checks prove the trace is complete, not that it is true. 5.5 covers
the truth.

### 5.7 Who writes what

| Who | Writes | When |
|---|---|---|
| Spec author (the main session, with `superpowers:brainstorming`) | Rules blocks and the Stages line; runs `--rules` | While writing the spec, before owner approval |
| Owner | Approves the spec, rules included, in plain language | At spec approval; again when a ruling should change a rule |
| Planner | Rule trace and Readings | In the plan |
| Reviewer | `rule:` tags; trace-truth findings | In each review |

The authoring guidance (fields, quantifiers, append-only ids) goes in a
`.claude/rules/` file the main session reads when it writes a spec. The
planner and reviewer agent files gain the trace and tag duties, each worded
"when the spec has rules".

### 5.8 Compatibility

A spec without rules, and every plan whose spec has none, validate exactly as
today. Existing tests pass unedited. This spec itself carries no rules: the
format is what is being approved (my call). The first spec written after this
section merges is the first to carry them.

### 5.9 Testing

Fixture specs and plans for every check in 5.6, each passing and failing; a
plan whose spec has no rules (no new findings); a child item whose Covers
limits the scope; a retired rule (not required in the trace, not citable).

## 6. Logic layer in the backlog view

### 6.1 Source and nodes

A new source type `spec-rules` reads the step's spec (under `docs/`, already
allowed), its plan's Rule trace and Readings, and the `rule:` tags in the
step's ledger review files (under `.superpowers/`, already allowed). It
yields one `rules` node under each step whose spec has rules, `rule-group`
nodes under it, and `rule` nodes under those; for a child step, only the
rules of its Covers sections. `schema.json` declares the new kinds, a
`retired` status and the edges. Steps without rules show nothing new.

The `rules` node's pane has three views, chosen by tabs: Rules (6.2, the
default), Flow (6.3) and Trace (6.4). The owner does not pick one; they
complement each other. [owner] There is no "As written" view. [owner]

All three are read-only, in S17's look (dark, monospace, the same tree and
pane), and stay current the way S17 does.

### 6.2 Rules: tree and rule pane

- The tree shows groups collapsed, each with its summary line. Opened, each
  rule shows its id, short name and a provenance badge.
- A rule's pane shows its clauses as labelled rows (When, Must, Never,
  Unless), each with its source tag linking to the spec section; under them,
  the Says sentence, set apart as the original text; then its stage, the
  tasks that trace it, its Readings lines, and its findings (5.5) with
  severity.

### 6.3 Flow

The Stages line, drawn left to right as boxes. Each rule whose stage is a box
is a pin on that box (id and short name; selecting it opens its pane). Rules
with stage `always` sit in one band under all boxes, labelled "always holds".

### 6.4 Trace

A grid: rows are the plan's tasks, columns are the groups, and each cell
lists the rule ids that task traces in that group. Each rule carries two
badges: how many tasks trace it, and how many findings name it. A rule with
no task and no `no task` reading is marked. Before a plan exists, the view
shows the rules only.

### 6.5 Testing

Tree-builder tests on fixtures: a step with rules, a child scoped by Covers,
a retired rule, a step without rules (tree unchanged; the S17 agreement test
passes). The flow and grid layout data come from pure functions with unit
tests; the page gets a no-writes test as in S17.

## 7. Running ahead

### 7.1 What runs

While reviewer N reviews task N, a preparer reads for task N+1: its brief, the
files and graph queries the task names, the code around them. It writes
nothing to the step worktree and runs no build. Its notes stay outside the
step worktree (the session scratchpad) until used. This is the study's
cheapest variant: no second worktree, no cargo, no flush cost beyond reading
tokens. [study]

The preparer is a new agent file, `.claude/agents/preparer.md`, with
read-only tools (Read, Glob, Grep, the graph and fff tools), so it cannot
edit by construction. It returns its notes as its report, which `/step`
saves. Model: `sonnet`.

(my call) The study and the owner's brief speak of the next task's
implementer itself reading ahead. That needs the implementer held after
reading and released after the review, which takes `SendMessage`, and
`/step` has none (an open owner question on S19). So a separate read-only
preparer reads, and a fresh implementer starts from its notes. If the owner
adds `SendMessage`, the literal version can replace this.

No preparer runs when task N or N+1 is in saboteur scope (`ledger*`, Spark
metering, state hash): their fix rounds re-pin values most often, so notes go
stale most often. [study]

### 7.2 Mechanics in /step and the ledger

`/step` section 4 gains one step: when it spawns reviewer N, it also spawns
the preparer for N+1, in the same message. When review N passes, implementer
N+1 is spawned fresh with its brief and the notes path, and is told the notes
predate its start.

This needs no resume, so no `SendMessage`. A review usually outlasts the
5-minute cache, so a resumed preparer would be cold anyway, and a fresh
implementer reading a short notes file is cheaper. The open owner question on
S19 is not touched.

The ledger's cost table gains a column:
`step | agent | model | tokens | duration | prep`, where `prep` is `used`,
`stale`, `discarded` or empty. The notes are copied into the ledger with task
N+1's commit, as `task-<N+1>-prep.md`. Discarded preparer spawns stay in the
table; they are real spend.

### 7.3 When notes are discarded

- Review N passes with no fix round: the notes are `used`.
- Review N needs a fix round: the notes are `stale`. Implementer N+1 still
  gets them, with the N..N' diff, and re-reads what the fix touched.
- The fix changes any value under the plan's "Pinned values", or the plan is
  revised: the notes are `discarded`, and N+1 starts without them.

### 7.4 Measure

Against the study's marks: M1 first-pass clean (per task); M2 time saved in
the task loop (implementer N+1's time to its first commit, against the
ledgers' past rates); M3 waste (preparer tokens of stale or discarded notes,
as a share of step tokens; the study's bar was 10%). Descriptive on the first
step that uses it. Edit speculation waits for these numbers (section 12).

## 8. Parallel lanes for split children

### 8.1 Admitting a pair

Two child steps of one umbrella may run at once only when the owner names the
pair at split approval. `/step` section 2.10 then writes `parallel: <reason>`
on both children's items in the approval commit, so it is on `main` before
either lane starts. `backlog-rules.mjs` exempts umbrellas only, so each child
needs its own line. The reason names the pair, the files they share and the
merge order. The split proposal format does not change (section 11).

**An umbrella approved before this section merged** (S9 most likely: its split
waits for approval under today's `/step`). One commit on `main`, with the
owner's yes, adds `parallel:` to both children before the second lane starts.
This strains the rule that item edits travel with their work; it is a one-off
for umbrellas approved before 8.1 existed.

### 8.2 Worktrees and builds

One worktree per child, as today, each cut from a `main` that holds all its
dependencies. One cargo target directory per worktree. Before the first pair
that builds Rust, two concurrent full checks are measured once (time, peak
memory). If they do not fit, a lock around the full check serializes only the
builds; the agents' work still overlaps. [study]

### 8.3 Lane rules

At most one lane at a time touches economy or saboteur scope. [study] The
part that holds a paid run runs alone, and no lane builds while a paid run is
live. Each lane's plan names any persona or context cap rise it needs
(`.claude/rules/prompts.md`: a cap rises only when the plan names it). The
owner accepts that caps grow with the project: "I don't mind the persona cap
problem. I am aware it needs to grow with the project." [owner] So a cap rise
named in a lane's plan is normal, not a stop. An overrun no plan named, found
at catch-up, is a stop.

### 8.4 Catch-up before merge

A lane never merges a tree that was not checked on top of the current main.
Before `/step` section 7, when `main` has moved since the lane was cut:
1. rebase the lane onto `main`;
2. re-measure every pinned value (golden hash, schema version, bindings,
   prompt caps); regenerate generated files, never resolve them by hand;
3. regenerate `.claude/backlog.md` in the catch-up commit (the study's option
   A; option B, regenerating only on main, changes a CLAUDE.md rule and is
   the owner's);
4. run the full check;
5. a scoped reviewer checks the catch-up diff (sonnet if only pins moved,
   opus if economy code moved);
6. re-run the saboteur if the catch-up touched its scope;
7. go to section 7. If `main` moved again meanwhile, repeat from 1.

Merge order: dependency order, then the economy lane first, so its pins and
saboteur result land against an unchanged main. [study]

### 8.5 Two in flight

Each lane runs in its own `/step` session at the repo root (my call). Section
1 already admits a second item when it has `parallel:`, and it keeps refusing
a second session on the same id. Section 7 checks that the catch-up base is
`main`'s tip before it merges. The umbrella report (section 1, item 4) lists
both lanes and where each is. Each lane rules its own OPEN entries; stops
that need the owner are presented together when both lanes wait.

### 8.6 The S9 pilot

The owner will try lanes on S9: "I will try with S9." [owner] If S9's
approved split has the study's first-wave pair, P1 Places ∥ P2 Homes and
lodging, that pair is the pilot, with P2 (economy) merged first. Otherwise
the pilot is the first approved pair that meets 8.3. Section 8 merges before
the pair starts.

Marks, fixed here before it runs (all reported, no thresholds):
- wall clock from the first cut to the second merge, against the two lanes'
  durations summed;
- catch-up cost: time, tokens, conflicts, pins re-measured;
- the merged tree passes the full check, and no fix step is scoped from a
  collision after the merge;
- the concurrent-check measurement of 8.2;
- the owner's answer to "can I track two lanes?".

### 8.7 Testing

`backlog-rules` fixtures: two children with `parallel:` admitted, one without
refused. The `/step` text is checked by the pilot, not by tests.

## 9. Settings and hooks

### 9.1 The auto-mode description

The global `autoMode.environment` in `~/.claude/settings.json` describes
another repository, not agent-world (read 2026-11-24). The owner uses auto
mode here, so its classifier is told the wrong trusted repo and the wrong
sensitive paths.

The first task finds out, from the Claude Code docs and a harmless trial,
whether `autoMode.environment` is honoured in a project's
`.claude/settings.json` or `.claude/settings.local.json`. That is unverified
today.
- If it is: agent-world's description goes in the project file (the builder
  says which file and why), and the owner is offered a diff that moves the
  other project's text into that project's own file.
- If it is not: the owner gets a proposed global text that is correct for
  every project that shares it.

The step never edits the global file. No committed file copies the current
global text, because it describes another private project.

### 9.2 The search gate

The global `~/.claude/hooks/fff-bash-gate` reads only the first token of a
command, so `cd x && grep …` passes. This spec's own session saw it pass on
2026-11-24. The fix checks every segment, split the way `lib/paid-run.mjs`
splits (on `&&`, `||`, `;`, `|` and newlines), and keeps the git and gh
exemption per segment. It is delivered as a proposed diff with its test
cases, for the owner to apply.

### 9.3 No cargo in a live run's worktree

Nothing enforces this CLAUDE.md rule today. A new project hook on Bash reads
the live-run marker (`run-marker.mjs where`; the marker records the run's
worktree) and denies a command with a `cargo` segment whose working directory
(the hook's cwd, or a `cd` before it) is inside that worktree. It reuses
`lib/paid-run.mjs`'s segment splitter. An unreadable marker, or one whose pid
is not running (a run that died without clearing it), gives `ask`, not deny
or allow (my call). Its blind spots are the paid-run gate's: variable
indirection, and a script file written and then run. It lives in
`.claude/hooks/` and `.claude/settings.json`, project files, so it lands in a
step commit.

### 9.4 Testing

The cargo hook: `cd <run worktree> && cargo test` denied; cargo elsewhere
allowed; no marker, allowed; a bad marker, ask; a marker whose pid is dead,
ask. The search-gate diff carries
its own cases. 9.1 is settled by its trial, recorded as evidence.

## 10. Measurement

### 10.1 What each /step records

From the first `/step` after this section merges:
- actions per model turn, per agent type (the batching study's method);
- cache re-writes after gaps, by cause (the cache study's method);
- the running-ahead marks of 7.4, when a preparer ran;
- the lane marks of 8.6, when lanes ran;
- for a spec with rules: the share of findings tagged with a rule id, and the
  counts of untraced rules and rulings;
- the commit of the agent text in force (S19's rules merged at e5aae29), so a
  change in the numbers can be tied to a change in the text.

### 10.2 Where it goes

A `## Measures` section in the ledger's `progress.md`, and one Evidence line
on the item. Descriptive, no thresholds. S19's pending measure (actions per
turn and re-writes on S9's first child) is the first entry.

### 10.3 The tool

The studies' scripts (the batching study's appendix;
`docs/studies/2026-11-24-cache-health/scripts/`) become one read-only tool,
`.claude/tools/step-measures.mjs`. It takes a step's time window and prints
numbers only, never transcript content. It also settles the batching study's
open question on "0 logged" scripts, by checking whether those scripts called
`edit`, `write` or `file`. Tests run on fixture transcripts.

## 11. Order, and S9

S9 is in another session, waiting for the owner to approve its split. This
spec does not touch S9's item, worktree or proposal.

- **The logic layer keys on "the spec has rules".** S9's spec (2026-11-08)
  has none, so S9's children's plans and their validation are unchanged, and
  the split pilot's marks (S18 spec, section 8) stay clean. Sections 5 and 6
  may merge while S9 runs.
- **No child of this spec edits the split rule or the proposal format** until
  S9's split-pilot marks are recorded. That is why 8.1 writes `parallel:` at
  approval instead of adding a proposal field.
- **Section 8 merges before S9's first lane pair starts.** S9's children that
  run before then run in series, as today.
- **Section 7 is not piloted on a lane pair**, so its timings do not mix
  with the lane marks.
- **Section 10 comes early**, so S9's children are measured. Section 9 is
  independent; its global parts wait for the owner.

Suggested order (the planner decides): 10 and 8, then 9, then 7, then 5, then
6.

## 12. Study options not yet taken

Nothing useful is dropped. Each option the studies raised that this spec does
not build has a place ("Later" means a later step, not this spec):

| Option | Study | Where |
|---|---|---|
| Edit speculation in a second worktree | speculation | Later: if 7.4 shows first-pass clean at about 0.8 or better (a proposed bar, not a mark) and a saving worth the cold builds |
| Speculation only on tooling steps | speculation | Later, with edit speculation |
| Per-lane persona budget | speculation | 8.3, as cap rises each plan names |
| Serialized full checks (build lock) | speculation | 8.2, only if the measurement needs it |
| Index regenerated only on main (option B) | speculation | Owner's; changes a CLAUDE.md rule |
| Explicit-quantifier pass, blind on another step | logic layer | 5.2 makes it an authoring rule; later, a blind test on another closed step, marks fixed first |
| Rule ids in the plan | logic layer | Section 4: dropped on the study's evidence; Readings keep the plan's part |
| Hooks that enforce the batching rules | batching | Later, if 10.1 shows the rules ignored |
| Sandbox auto-allow with a cargo trial | batching | Later |
| Owner's between-task prompt queue | batching | Declined by the owner |
| "0 logged" scripts question | batching | 10.3 |
| Warm resume (`SendMessage` in `/step`) | cache | Owner's open question on S19 |
| Idle compaction before the 1-hour cache expires | cache | Later, once its timing is confirmed |
| 1-hour subagent cache | cache | Rejected: a measured net loss |
| Stable prefix (no mid-session model or MCP changes) | cache | Already met |

## 13. Left to the builder

- The exact markdown of rules blocks and the trace, within 5.2 and 5.4, as
  long as a parser reads it without guessing.
- How `--rules` shares code with `checkPlan` and `checkSplit`.
- The page's look for the three views, within 6.2 to 6.4 and S17's style:
  plain HTML, CSS and inline SVG, no libraries.
- The `rule:` tag's exact form in review files.
- The preparer's prompt, and where its notes sit in the scratchpad.
- Whether the build lock of 8.2 is needed, from the measurement.
- Wording of all agent and skill text.

## Not work

For a split's Coverage: §1 Intent, §2 Goals, §3 Constraints, §4 Approaches,
§11 Order and S9 (guidance to the planner and the orchestrator), §12 Study
options not yet taken, §13 Left to the builder.

## 14. Builder check answers (2026-11-24, my calls unless marked)

A fresh builder read this spec before the owner. Its questions, and the answers:
- **Planner rulings (5.4) (my call).** A ruling that departs from an `[owner]` rule stops the step for the owner, as `/step` section 3 already stops on a spec's "decided" line. Other rulings are written to the item's Decisions and reported at the end; they do not stop the step.
- **The autoMode trial (9.1) (my call).** An agent cannot switch auto mode on or watch its classifier, so the trial is an owner check, not a task: the step writes the candidate project-level setting and a two-line procedure, and stops for the owner to try it in their own session. 9.2 and 9.3 do not wait on it.
- **Catch-up (8.4) (my call).** Catch-up merges `main` into the lane instead of rebasing, so recorded commit ranges, review packages and the kept branch stay valid. Then the lane's checks re-run.
- **Order against S9 (owner).** See the question put to the owner on 2026-11-24; the answer is recorded under section 11 when given.
