# Rules in Specs and Plans Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give a spec's rules a checked format and make every plan of a spec with rules trace them: `validate-plan --rules <spec>` checks `#### Rules` blocks and the `**Stages:**` line (`rule-format`, `rule-stage`, `rule-id`, `rule-quote`), a plan whose spec has rules is checked for its `### Rule trace` and `### Readings` (`trace-missing`, `trace-task`, `trace-unknown`, `trace-untraced`, `reading-id`), a child step is scoped to the rules under its part's sections, and the planner, reviewer, `/step` section 3 and a new `.claude/rules/` file carry the duties (spec §6, §14's first answer).

**Architecture:** Two new pure modules: `.claude/tools/lib/spec-rules.mjs` (spec text → stages, blocks, rules, prose; spec findings) and `.claude/tools/lib/plan-trace.mjs` (plan text → trace rows and readings; trace findings), plus `.claude/tools/lib/rule-scope.mjs` (a child's covered sections from its parent's split proposal, read with the existing `parseProposal`, and the rules under them). `.claude/tools/validate-plan.mjs` gains a `--rules <spec>` mode and, in plan mode, one more findings source that does the IO (item, spec, parent, proposal) and returns nothing unless the item is not closed and its spec has at least one rules block. Text: `.claude/agents/planner.md`, `.claude/agents/reviewer.md`, `.claude/skills/step/SKILL.md` section 3, and `.claude/rules/spec-rules.md`, each pinned by a text test. `plan-rules.mjs`, `plan-deferred.mjs`, `split-rules.mjs` and `backlog-parse.mjs` are not edited.

**Tech Stack:** Node 24 ESM, `node:test` and `node:assert/strict`, no dependencies; Markdown agent, skill and rule text.

**Spec:** `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` §6 (owner-approved 2026-11-24).

**Also binding:** the spec's constraints section and its builder-check answer on planner rulings, quoted in Context, not claimed.

**Backlog item:** S29

**Item file:** `.claude/backlog/items/S29-rules-in-specs-and-plans.md`. **Ledger:** `.superpowers/sdd/2026-11-26-rules-in-specs-and-plans/`. **Worktree:** `/home/lestairon/projects/agent-world/.worktrees/S29-rules-in-specs-and-plans`, branch `step/S29-rules-in-specs-and-plans`.

**Premise check (2026-11-26, planner).** The premise holds. Nothing of §6 is built: the only `#### Rules` line in `docs/` is the example inside §6.2's `~~~markdown` fence (spec line 387), no spec has a `**Stages:**` line, no module or test names `rule-format`, `trace-missing` or `### Rule trace`, and neither agent file mentions rules blocks. What §6 relies on exists on `main`: P4's (S24) `— check: hard|soft` finding tag in `reviewer.md`, `ledger-measures.mjs` already counting `rule: R<n>|none` tags, `outsideFences` and `planTasks` in `plan-rules.mjs`, `specSections` and `parseProposal` (with `**Becomes:**` parsed) in `split-rules.mjs`, and the parent `split:` field on S20 with `**Becomes:** S29` on P9. `.claude` is not in the code graph (S28's premise check: a graph search for these names returns 0 nodes), so every file was read directly on this branch; the excerpts are in Context.

## Owner decisions

- 2026-11-26 — ruling (planner) — **Plan whole, no split.** One responsibility (the rules format and its checks, with the text that names them), 9 tasks, no economy code; the validator tasks and the text tasks share `validate-plan.mjs` and the rule ids the text must list, so they cannot be judged apart. The split proposal sized P9 at 9. Cost if wrong: a longer branch review.
- 2026-11-26 — ruling (planner) — **A child's scope comes from its parent's `split:` proposal and the part whose `**Becomes:**` is the child's id** (spec §6.6 leaves it to the builder: "one of the two"). No new item field: it needs no authoring, every existing child already resolves (S20's proposal has `**Becomes:** S21` … `S31`), and a `covers:` field written as a list (`[§6, §7]`) would hit `backlog-parse`'s "must be a single value, not a list" error and drop the item from the index. `split-rules.mjs` is only imported. When the item has a `parent:` but the part cannot be found (no parent item, no `split:`, unreadable proposal, no part becomes the id), every rule is in scope: the check over-asks rather than under-asks, and each `trace-untraced` message says "scope: all rules (part not found)". Cost if wrong: a child planner writes `no task` readings for rules outside its part.
- 2026-11-26 — ruling (planner) — **The retired form.** §6.2 says "struck through, dated, with a reason" and gives no line. The form is `- ~~**R<n> <name>** · stage: <stage> · [<provenance>]~~ · retired <YYYY-MM-DD>: <reason>`. A retired rule keeps its id and may keep its clause lines; its clauses and Says are not checked, it is never live, and citing it is `trace-unknown`. Cost if wrong: one regex and the guidance example change.
- 2026-11-26 — ruling (planner) — **Clause and Says forms.** A clause is `  - <When|Must|Never|Unless>: <text> (<source>)`: the last parenthesised group at the line's end holds one or more sources separated by `; `, each `§<n>(.<m>)*`, `owner <YYYY-MM-DD>` or `study: <name>`. Says is `  - Says: "<sentence>"`, exactly one per live rule. A rule header is `- **R<n> <name>** · stage: <stage> · [owner|call|builder]`, the name two to five words. The block's first non-blank line is `Group: <summary>`. Any other non-blank line in a block is a `rule-format` finding. Cost if wrong: a spec author meets a stricter form than the example; the guidance file shows it.
- 2026-11-26 — ruling (planner) — **`rule-quote` compares with whitespace collapsed.** The spec's prose is hard-wrapped at about 78 columns, so an exact substring match would fail almost every real Says. Both the Says text and the prose (every line outside fences and outside rules blocks, headings included, joined by a space) have runs of whitespace collapsed to one space and are trimmed; then a literal substring test. Markup (backticks, asterisks) must match exactly. Cost if wrong: a Says that differs only in wrapping passes, which is the intent.
- 2026-11-26 — ruling (planner) — **Block ownership.** A `#### Rules` heading (the line, trimmed at the end, equals `#### Rules`, outside fences) opens a block that runs to the next heading line of any level (`#` to `######` then a space) outside fences, or the end. It belongs to the innermost numbered section above it (`## N.` or `### N.M`, read with the same patterns as `specSections`). A second block in the same section, or a block above every numbered heading, is a `rule-format` finding. Section containment compares dot-separated parts (as `sectionsMeet` does), so §5.1 contains §5.1.x-style ids but not §5.12, and §6 contains §6.4. Cost if wrong: a block meant for a parent section is read under its last sub-section.
- 2026-11-26 — ruling (planner) — **`rule-id` also catches a deleted rule.** Ids are `R<n>`, unique across live and retired rules, and run R1..R<max> without gaps (append-only, retired never deleted, §6.2), the same rule `deferred-rules.mjs` applies to `D<n>` records. Cost if wrong: a spec author who deleted a rule restores it as retired.
- 2026-11-26 — ruling (planner) — **`rule-stage`.** A spec with at least one rules block needs a `**Stages:**` line in its header (a line starting `**Stages:**` before the first `## ` line, outside fences), a comma-separated list of non-empty names; this spec's header is one long ` · `-joined line, so `**Stages:**` must be its own line, and the guidance file says so. A live rule's stage is a listed stage or `always`. Cost if wrong: none; the line is new.
- 2026-11-26 — ruling (planner) — **When the plan checks run.** The five trace checks run only when the plan's item is found and is not closed, its `spec:` is a repo-relative path that reads, and that spec has at least one rules block. The spec comes from the item's `spec:`, as the deferred check reads it (S25-D16). Gating on "not closed" mirrors `plan-deferred.mjs`: without it, the day this spec gains a rule, S21 to S28's closed plans would fail `trace-missing`. An unreadable spec gives no finding (`/step` 1.2 already stops on a missing spec). Cost if wrong: a closed plan is never re-checked against rules added later, which is the intent.
- 2026-11-26 — ruling (planner) — **The trace and readings forms.** `### Rule trace` holds a table whose header row is `| Task | Rules |`, a separator row, then one row per task: the task cell `<n>` or `Task <n>`, the rules cell ids separated by commas, written out (a token that is not `R<n>`, such as `R1-R3`, is `trace-unknown` "write ids out, no ranges"). `### Readings` holds `- R<n> reading: <text>`, `- R<n> ruling: <text>` or `- R<n> no task: <text>` lines, or the single line `- none`; lines not starting `- ` are prose. Both sections are required (`trace-missing` names whichever is absent); each runs to the next level 1 to 3 heading outside fences. Cost if wrong: one table form to relax.
- 2026-11-26 — ruling (planner) — **What each trace check covers.** `trace-task`: a task (`planTasks`) with no row, a row with no id, a row whose task cell is not a task of the plan or not a number, two rows for one task. `trace-unknown`: a cited token that is not `R<n>`, or an id the spec lacks, or a retired id. `trace-untraced`: a live in-scope rule that no row cites and no `no task` reading names. `reading-id`: a `- ` line in Readings that is not one of the three forms or `- none`, or that names an id the spec lacks (a retired id may be read or ruled on). A cited rule outside the child's scope is allowed. Cost if wrong: a check moved between two ids.
- 2026-11-26 — ruling (planner) — **A ruling against an `[owner]` rule stops the step through `/step` section 3** (spec §14: "A ruling that departs from an `[owner]` rule stops the step for the owner, as `/step` section 3 already stops on a spec's "decided" line"). The planner cannot stop a step, so it writes both the `- R<n> ruling:` Readings line and an `OPEN` entry under `## Owner decisions` naming the rule as `[owner]`; section 3's stop list gains "departs from an `[owner]` rule". Other rulings stay ordinary `OPEN`-free planner rulings. Cost if wrong: one sentence in section 3.
- 2026-11-26 — ruling (planner) — **The reviewer's tag order is `— rule: <R<n>|none> — check: <hard|soft>`, check last.** `unit-record.mjs` anchors `—\s*check:\s*(hard|soft)\s*$` at the line's end, and `ledger-measures.mjs` reads `rule:` anywhere in the line. The duty is worded "when the plan's spec has rules"; the existing examples (`- <finding> — check: soft`, `- summary <key>: … — check: soft`, `- note <line>: … — check: soft`) stay byte-identical because three tests pin them. A trace-truth finding is `- trace R<n>: <what the diff does not build> — rule: R<n> — check: soft`, `important`. Cost if wrong: one example re-worded.
- 2026-11-26 — ruling (planner) — **`--rules <spec>` reads the path as given** (like the plan argument), excludes `--split` and a plan argument (usage error, exit 2), and exits 0 with no output on a spec with no rules block. Cost if wrong: one flag form.

## Global Constraints

- Files this step may change: the files each task names, and this step's ledger. Nothing else. No world code, no cargo build; never read `.env`; never write under `~/projects/agent-world-data` or outside the worktree.
- Do not change: `.claude/tools/lib/plan-rules.mjs`, `.claude/tools/lib/plan-deferred.mjs`, `.claude/tools/lib/split-rules.mjs`, `.claude/tools/lib/backlog-parse.mjs`, `.claude/tools/lib/backlog-load.mjs`, `.claude/tools/lib/unit-record.mjs`, `.claude/tools/lib/ledger-measures.mjs`, `.claude/tools/lib/ledger-blocks.mjs`, `.claude/tools/lib/view-ledger.mjs`, the spec file, any item file, any existing plan or proposal. No child of this spec edits the split rule or the proposal format (§3).
- Changes are additive (§3): every existing plan, proposal, item, ledger and test passes unedited, except the re-pins Task 8 names in `planner-checks-text.test.mjs` (the id lists, `collectIds`'s module list and the deferred-wording regex). A re-pin is to the exact new text.
- Lib modules are pure: no IO, never throw on any input (non-string input reads as empty text). The CLI does all reading.
- New rule ids are written literally, as `rule: '<id>'` or `add('<id>'`, so `planner-checks-text.test.mjs`'s source scan finds them.
- Agent, skill and rule wording follows the house style: short declarative sentences, no "should", values in backticks, em dashes as in existing text.
- Full check before each commit, from the worktree root `/home/lestairon/projects/agent-world/.worktrees/S29-rules-in-specs-and-plans`:
  1. `node --test '.claude/tools/tests/*.test.mjs'`: all pass;
  2. `node .claude/tools/backlog-check.mjs --check --root /home/lestairon/projects/agent-world/.worktrees/S29-rules-in-specs-and-plans`: exit 0 (`- ! ` warning lines allowed);
  3. `node .claude/tools/preflight.mjs --root /home/lestairon/projects/agent-world/.worktrees/S29-rules-in-specs-and-plans`: exit 0, no `- ✗` line. A finding already present on the branch base is named in the report and not fixed.

## Review Focus

- **Old plans validate as today.** For every plan in `docs/superpowers/plans/` the CLI prints no line whose rule is one of the nine new ids; `--rules` on every spec in `docs/superpowers/specs/` exits 0 with no output (the pipeline spec's fenced `#### Rules` example is not a block). Task 6 proves it from the real files.
- **Fences are never structure**: a `#### Rules`, `**Stages:**`, `### Rule trace` or `### Readings` line inside a fence is ignored (`outsideFences` reused, not re-implemented).
- **Each check fires on its fixture and only there**: one failing fixture per check id, and the passing fixture gives `[]`; a retired rule keeps its id, is not live and is not quoted.
- **Scope is the part's sections, by dot parts**: a part covering §6 gets rules in §6.4; a part covering §5.1 does not get §5.12's.
- **The gate**: a closed item, an unreadable spec, or a spec with no block gives no trace finding; the CLI never throws on a missing parent, `split:` or proposal.
- **The tag order** keeps `readReview`'s `check` and `ledgerMeasures`'s `withRuleId` both reading the new example (Task 9's test runs both).
- **The rule list cannot drift**: `planner-checks-text.test.mjs` scans the two new modules, lists all nine ids, and fails on any rule id composed in a form other than the two known ones (S28-D14).

## Deferred records

- S19-D2 — left — reviewer.md's big-output bullet and SKILL.md's wrap line, which this step does not edit (it adds a Rules paragraph and one Branch review word)
- S20-D1 — left — `.claude/tools/lib/view-ledger.mjs` not edited here
- S20-D2 — left — a measures change (view-ledger.mjs, step-measures.mjs); this step edits only SKILL.md section 3
- S20-D5 — left — `.claude/tools/lib/unit-pane.mjs`, `.claude/tools/backlog-view/static/app.js` not edited here
- S20-D6 — left — `.claude/tools/lib/unit-pane.mjs`, `.claude/tools/backlog-view/static/app.js`, `.claude/tools/backlog-view/static/style.css` not edited here
- S20-D8 — left — `.claude/tools/lib/unit-pane.mjs`, `.claude/tools/backlog-view/static/app.js` not edited here
- S25-D1 — left — `.claude/tools/tests/deferred-records.test.mjs` not edited here
- S25-D2 — left — `.claude/tools/lib/deferred-records.mjs` not edited here
- S25-D3 — left — `.claude/tools/lib/deferred-records.mjs` not edited here
- S25-D4 — left — `.claude/tools/lib/deferred-rules.mjs` not edited here
- S25-D5 — left — `.claude/tools/lib/deferred-rules.mjs`, `.claude/tools/backlog-check.mjs` not edited here
- S25-D6 — left — `.claude/tools/lib/deferred-match.mjs` not edited here
- S25-D7 — left — `.claude/tools/lib/plan-deferred.mjs` not edited here
- S25-D8 — left — `.claude/tools/lib/plan-deferred.mjs` not edited here
- S25-D9 — left — `.claude/tools/lib/plan-deferred.mjs`, `.claude/tools/tests/plan-deferred.test.mjs` not edited here
- S25-D10 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S25-D11 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S25-D12 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S25-D13 — left — `.claude/tools/tests/step-deferred-text.test.mjs` not edited here
- S25-D14 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S25-D17 — left — `.claude/tools/tests/step-deferred-text.test.mjs` not edited here
- S25-D18 — left — `.claude/tools/tests/deferred-backfill.test.mjs`, `.claude/tools/tests/deferred-backfill-cli.test.mjs` not edited here
- S25-D19 — left — `.claude/tools/deferred-backfill.mjs` not edited here
- S25-D20 — left — `.claude/tools/deferred-backfill.mjs` not edited here
- S25-D21 — left — `.claude/tools/lib/deferred-backfill.mjs` not edited here
- S25-D23 — left — `.claude/tools/lib/deferred-backfill.mjs` not edited here
- S25-D24 — left — `.claude/tools/lib/deferred-match.mjs`, `.superpowers/sdd/2026-11-12-contracts-that-deliver-goods/progress.md` not edited here
- S32-D1 — left — `.claude/tools/lib/orchestrator-measures.mjs`, `.claude/tools/tests/orchestrator-measures.test.mjs` not edited here
- S32-D2 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here
- S32-D3 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here
- S32-D4 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here
- S32-D5 — left — `.claude/tools/lib/ledger-measures.mjs` not edited here
- S32-D6 — left — `.claude/tools/lib/ledger-measures.mjs`, `.claude/tools/lib/view-ledger.mjs` not edited here
- S32-D7 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here
- S32-D10 — left — `.claude/tools/spawn-wait.mjs` not edited here
- S32-D11 — left — `.claude/tools/lib/spawn-wait.mjs` not edited here
- S32-D12 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S32-D13 — left — `.claude/tools/tests/step-orchestrator-text.test.mjs` not edited here
- S32-D18 — left — `.claude/tools/tests/step-resume.test.mjs`, `.claude/tools/step-resume.mjs` not edited here
- S32-D19 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S32-D20 — left — `.claude/tools/tests/step-measures-text.test.mjs` not edited here
- S32-D22 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S32-D23 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S28-D2 — left — `.claude/tools/tests/step-read-ahead-text.test.mjs` not edited here
- S28-D3 — taken — Task 9
- S28-D5 — left — `.claude/tools/tests/step-unit-text.test.mjs` not edited here
- S28-D6 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S28-D7 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S28-D8 — left — `.claude/tools/lib/context-pack.mjs` not edited here
- S28-D9 — left — `.claude/tools/lib/context-pack.mjs` not edited here
- S28-D10 — left — `.claude/tools/lib/context-pack.mjs` not edited here
- S28-D11 — left — a SKILL.md paragraph this step does not edit (it edits only section 3)
- S28-D12 — left — `.claude/tools/context-pack.mjs` not edited here
- S28-D13 — left — `.claude/tools/context-pack.mjs` not edited here
- S28-D14 — taken — Task 8
- S28-D15 — taken — Task 8
- S31-D1 — left — `.claude/tools/lib/unit-record.mjs` not edited here
- S31-D2 — left — `.claude/tools/lib/unit-record.mjs` not edited here
- S31-D3 — left — `.claude/tools/lib/unit-record.mjs` not edited here
- S31-D4 — left — `.claude/tools/lib/unit-record.mjs` not edited here
- S31-D5 — left — `.claude/tools/tests/view-tree-unit.test.mjs` not edited here
- S31-D7 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S31-D8 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S31-D9 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S31-D11 — left — `.claude/tools/lib/unit-changed.mjs` not edited here
- S31-D12 — left — `.claude/tools/lib/unit-record.mjs` not edited here
- S31-D13 — left — `.claude/tools/tests/backlog-view-static-unit.test.mjs` not edited here
- S31-D14 — left — `.claude/tools/lib/view-deferred.mjs` not edited here
- S31-D18 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S31-D19 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S31-D20 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S31-D23 — left — `.claude/tools/lib/unit-pane.mjs` not edited here
- S27-D1 — left — `.claude/tools/lib/cargo-gate.mjs` not edited here
- S27-D2 — left — task-brief assembly is the orchestrator's; this step edits only planner.md's Plan format, validate-plan and Rules paragraphs
- S27-D3 — left — `.claude/tools/tests/cargo-run-gate.test.mjs` not edited here
- S27-D4 — left — `.claude/tools/tests/read-log.test.mjs`, `.claude/hooks/read-log.sh` not edited here
- S27-D6 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here
- S27-D7 — left — `.claude/tools/tests/step-measures-cli.test.mjs` not edited here

### Context

#### Spec §6, whole (the section this step builds)

The excerpt holds a fenced example, so it is fenced with four backticks here.

````text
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
````

#### Spec §3 (constraints that bind every child) and §14 (the ruling stop)

~~~text
- Tooling only: dependency-free Node in `.claude/tools/`, tests in
  `.claude/tools/tests/*.test.mjs`; agent and skill text in `.claude/`.
- Changes to `validate-plan`, `plan-rules`, `split-rules`, `backlog-rules`
  and the view are additive. Existing plans, proposals, items, ledgers and
  tests pass unedited.
- The planner writes only plans and ledgers (write guard). It cannot edit a
  spec, so it cannot edit rules.
- No child of this spec edits the split rule or the proposal format until
  S9's split-pilot marks are recorded (section 11).

§14: - **Planner rulings (6.4) (my call).** A ruling that departs from an `[owner]` rule stops the step for the owner, as `/step` section 3 already stops on a spec's "decided" line. Other rulings are written to the item's Decisions and reported at the end; they do not stop the step.
~~~

#### Split proposal P9 (the part this step is) and the parent item

~~~text
### P9: Rules in specs and plans
**Covers:** §6
**Depends on:** P4
**Becomes:** S29
**Rule check:** Validator code (`validate-plan`, `plan-rules`) plus planner/reviewer text and a `.claude/rules/` file; all checks key on "the spec has rules", so old plans validate unchanged; `rule:` sits beside P4's `check:` tag; never edits `split-rules.mjs` or the proposal format; no economy code. 9 tasks.

Proposal Context, P9: `lib/split-rules.mjs` treats only `## N.` and `### N.M` headings as coverage units (`specSections`), which is why rules blocks are level-4 headings. A child's covered sections can be read with its exported `parseProposal` (read-only use; the file is not edited).

.claude/backlog/items/S20-pipeline-from-studies.md frontmatter:
id: S20
status: in-progress
split: docs/superpowers/plans/2026-11-24-pipeline-from-studies-split.md
spec: docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md

.claude/backlog/items/S29-rules-in-specs-and-plans.md frontmatter:
id: S29
status: planned
parent: S20
spec: docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md
~~~

#### validate-plan.mjs today (the CLI Tasks 2 and 5 extend)

~~~js
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadItems, loadRecords } from './lib/backlog-load.mjs'
import { parseItem } from './lib/backlog-parse.mjs'
import { checkPlanDeferred } from './lib/plan-deferred.mjs'
import { checkPlan } from './lib/plan-rules.mjs'
import { checkSplit, parseProposal } from './lib/split-rules.mjs'

function parseArgs(argv) {
  const opts = { file: null, split: false, root: join(dirname(fileURLToPath(import.meta.url)), '..', '..') }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--split' && !opts.split) opts.split = true
    else if (a === '--root' && argv[i + 1] !== undefined) opts.root = argv[++i]
    else if (!a.startsWith('--') && opts.file === null) opts.file = a
    else return null
  }
  return opts.file === null ? null : opts
}

// ... itemExists(root, id) ...

// The plan's **Backlog item:** id (first word after the label, backticks
// stripped), read from the header before the first `## ` line.
function planItemId(text) {
  for (const raw of text.split(/\r?\n/)) {
    if (raw.startsWith('## ')) break
    const m = /^\*\*Backlog item:\*\*\s*(\S+)/.exec(raw)
    if (m) return m[1].replace(/`/g, '')
  }
  return null
}

function deferredFindings(text, root) {
  const id = planItemId(text)
  const found = id === null ? undefined : loadItems(root).find((it) => it.errors.length === 0 && it.meta.id === id)
  const item = found ? { id: found.meta.id, status: found.meta.status, spec: found.meta.spec } : null
  const records = loadRecords(root).flatMap((e) => e.records)
  return checkPlanDeferred(text, { item, records })
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  let text
  try {
    text = readFileSync(opts.file, 'utf8')
  } catch (e) {
    process.stderr.write(`validate-plan: cannot read ${opts.file}: ${e instanceof Error ? e.message : String(e)}\n`)
    return 2
  }
  const backlogItemExists = (id) => itemExists(opts.root, id)
  let findings
  if (opts.split) {
    const specPath = parseProposal(text).spec
    let specText = null
    if (specPath !== null && !isAbsolute(specPath) && !specPath.split('/').includes('..')) {
      try {
        specText = readFileSync(join(opts.root, specPath), 'utf8')
      } catch {
        specText = null
      }
    }
    findings = checkSplit(text, { specText, backlogItemExists })
  } else {
    findings = [...checkPlan(text, { backlogItemExists }), ...deferredFindings(text, opts.root)]
  }
  for (const f of findings) process.stdout.write(`- ✗ ${f.rule} — ${f.message}\n`)
  return findings.length === 0 ? 0 : 1
}

process.exitCode = main()
~~~

#### plan-rules.mjs: outsideFences and planTasks (reuse, do not edit)

~~~js
const FENCE = /^ {0,3}(`{3,}|~{3,})/

// → [{ text, line }] for the lines outside fenced blocks. A fence closes on a
// run of the same character at least as long as the one that opened it.
export function outsideFences(text) {
  const out = []
  let open = null
  String(text)
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const m = FENCE.exec(raw)
      if (open) {
        if (m && m[1][0] === open[0] && m[1].length >= open.length && raw.trim() === m[1]) open = null
      } else if (m) {
        open = m[1]
      } else {
        out.push({ text: raw, line: i + 1 })
      }
    })
  return out
}

const isSectionBoundary = (t) => /^#{1,3}\s/.test(t)

// → [{ n, title, line, end }] for the `### Task N:` headings outside fences.
// line is the heading's 1-based line; end is the 1-based line of the next level
// 1-3 heading outside fences, or the line count + 1, so task n's section is
// lines line .. end - 1.
export function planTasks(text) {
  const tasks = []
  let current = null
  for (const { text: t, line } of outsideFences(text)) {
    if (!isSectionBoundary(t)) continue
    const m = /^### Task (\d+):\s*(.*?)\s*$/.exec(t)
    if (current) current.end = line
    current = m ? { n: Number(m[1]), title: m[2], line, end: 0 } : null
    if (current) tasks.push(current)
  }
  if (current) current.end = String(text).split(/\r?\n/).length + 1
  return tasks
}
~~~

`checkPlan` reads the header as the lines before the first `## ` line, finds `### Context` by `l.text.trimEnd() === '### Context'`, and ends a task body at any level 1 to 3 heading. Its findings are `{ rule, message }` pushed as `findings.push({ rule: 'task-files', message: … })`.

#### split-rules.mjs: specSections, Becomes, parseProposal (import only)

~~~js
// → [{ id, parent }] for '## N.' and '### N.M' headings outside fences.
export function specSections(specText) {
  const out = []
  for (const { text } of outsideFences(specText ?? '')) {
    const top = /^## (\d+)\.(?:\s|$)/.exec(text)
    if (top) {
      out.push({ id: top[1], parent: null })
      continue
    }
    const sub = /^### (\d+)\.(\d+)(?:[.\s]|$)/.exec(text)
    if (sub) out.push({ id: sub[1] + '.' + sub[2], parent: sub[1] })
  }
  return out
}

function parseBecomes(value) {
  const v = value === undefined ? '' : noTicks(value).trim()
  if (v === '' || v === '—' || v === '-') return { kind: 'pending' }
  const dropped = /^dropped\s+—\s+(.+)$/.exec(v)
  if (dropped) return { kind: 'dropped', reason: dropped[1].trim() }
  if (/^[A-Za-z][A-Za-z0-9]*$/.test(v)) return { kind: 'item', id: v }
  return { kind: 'bad', raw: v }
}

// → { title, backlogItem, spec, version, versionRaw, status, headings,
//     hasContext, parts, coverage } (see the plan, Task 2).
export function parseProposal(text) {
  const src = String(text ?? '')
  const lines = outsideFences(src)
  const titleLine = lines.find(({ text: t }) => /^# (.+)$/.test(t))
  const title = titleLine ? /^# (.+)$/.exec(titleLine.text)[1] : null
  const headings = line
// parts: [{ n, title, line, end, fields, covers: ["6", "7.3"] (§ and backticks stripped), dependsOn, estimate, becomes, outline }]
~~~

#### deferred-match.mjs: section containment by dot parts (the rule Task 5 copies)

~~~js
const parts = (s) => s.replace(/^§/, '').split('.')

// Ancestry compares dot-separated parts, so §5.1 is not an ancestor of §5.12.
export function sectionsMeet(a, b) {
  if (a.spec !== b.spec) return false
  const pa = parts(a.section)
  const pb = parts(b.section)
  const n = Math.min(pa.length, pb.length)
  for (let i = 0; i < n; i++) if (pa[i] !== pb[i]) return false
  return true
}
~~~

`sectionsMeet` is symmetric (either contains the other); scope needs one direction: a rule's section is in scope when some covered id is equal to it or an ancestor of it.

#### deferred-rules.mjs: the gap rule `rule-id` mirrors

~~~js
out.push({ id, rule: 'deferred-id', message: `ids must run D1..D${max} without gaps; missing ${missing.join(', ')} (records are dismissed, never deleted)` })
~~~

#### backlog-parse.mjs: why no `covers:` item field

~~~js
  for (const [key, value] of Object.entries(meta)) {
    if (key === 'tests') {
      if (!Array.isArray(value)) errors.push('tests must be an inline list, e.g. [K1, K2]')
    } else if (Array.isArray(value)) {
      errors.push(`${key} must be a single value, not a list`)
    }
  }
~~~

`loadItems(root)` (`lib/backlog-load.mjs`) returns `[{ file, meta, evidence, decisions, errors }]`; an item with errors is skipped by the deferred check (`it.errors.length === 0 && it.meta.id === id`).

#### The readers of finding tags (do not edit; Task 9 tests against them)

~~~js
// ledger-measures.mjs
const RULE = /\brule:\s*(R\d+|none)\b/
const CHECK = /\bcheck:\s*(hard|soft)\b/
...
function findingsOf(reviews) {
  const f = { tagged: 0, withRuleId: 0, ruleNone: 0, checkHard: 0, checkSoft: 0 }
  let any = false
  for (const text of reviews) {
    for (const line of text.split(/\r?\n/)) {
      const r = RULE.exec(line)
      if (!r) continue
      any = true
      f.tagged++
      if (r[1] === 'none') f.ruleNone++
      else f.withRuleId++
      const c = CHECK.exec(line)
      if (c) c[1] === 'hard' ? f.checkHard++ : f.checkSoft++
    }
  }
  return any ? f : null
}

// unit-record.mjs
const CHECK = /\s*—\s*check:\s*(hard|soft)\s*$/
// "A trailing \"— check: hard|soft\" gives check (else null)"; readReview(text) reads findings from the last "## Findings" block as { severity, text, check }
~~~

Pins that keep today's examples byte-identical: `step-unit-text.test.mjs` line 73 takes the first backticked `- … — check: hard|soft` in the reviewer's Checks paragraph and line 95 the `- summary … — check: soft` example; `step-read-ahead-text.test.mjs` line 77 needs `'- note <line>: <what is wrong> — check: soft'` verbatim, and line 82 matches `/^- note [^:]+: .+ — check: soft$/`. The fixture `tests/fixtures/step-ledger/task-2-review.md` writes `rule: R3 · check: soft`, a form `readReview` does not read as tagged; it is not edited.

#### reviewer.md today (Task 9 adds a paragraph and one contract word)

~~~text
**Checks.** A hard check is mechanical and has an exit code: the plan's full check, `pinned_values_unplanned` empty, the saboteur's `checkout_untouched`, `backlog-check`, `validate-plan`. A soft check is a judgment: your findings, a surviving mutant's weight, a summary's accuracy. Write `changes_requested` whenever the full check you ran did not end `EXIT=0`; an approval never overrides a failing hard check. Record the full check's last line in your review file as `full check: EXIT=<n>` and in `full_check` (`not run` if you did not see it finish). End each finding's own line with `— check: hard` or `— check: soft` (example: `- <finding> — check: soft`); the weights stay as they were: a soft `critical` or `important` still opens a fix round. When the verdict is `changes_requested`, propose `fault`: `input` (the plan or brief was wrong), `context` (an excerpt or the environment was missing or stale), `unit` (the work was wrong); `—` when approved.

**Branch review.** When you are given the whole branch range instead of one task, you also receive the ledger directory. Read the last `## Summary` block of every `task-<N>-review.md` in it (the reviewed summaries) and judge each `found:` and `open:` line as resolved (say where: the commit or file), deferred (say where: the plan's deferred records, a backlog item, or the review that defers it) or a finding at the severity of the gap. Write your review to `branch-review.md` in the ledger directory, return the full output contract as for a task (`verdict`, `full_check`, `critical`, `important`, `minor`, `pinned_values_unplanned`, `fault`, `summary`), and end `branch-review.md` with a `## Summary` block for the whole branch in the same five-line form.

**Marker.** When the spawn prompt names a marker path, write that file as your very last action, after your review file, holding one line: your `verdict`. Write nothing else there.
~~~

#### planner.md today (Task 8 edits these paragraphs)

~~~text
**Plan format.** The plan is `docs/superpowers/plans/<date>-<slug>.md`, in the shape the existing plans in that directory use:
- the title `# <Name> Implementation Plan`, then the line "For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans";
- header lines `**Goal:**`, `**Architecture:**`, `**Tech Stack:**`, `**Spec:**` and `**Backlog item:** <id>`, where the id names an existing item;
- `## Owner decisions` (optional; every entry starts with a date or `OPEN`), `## Global Constraints` (including the full check to run before each commit), `## Review Focus`, `## Deferred records`, then `### Context`;
- tasks as `### Task N: <title>`, numbered from 1 without gaps, each with `**Files:**` (Create, Modify, Test), `**Interfaces:**` (Consumes, Produces) and `- [ ] **Step N: …**` steps whose last step is the commit, with the commit message.
The orchestrator runs `validate-plan.mjs` on your plan and sends the findings back once; match the plan format exactly.

[... the **What validate-plan checks.** paragraph lists every plan and split id ...]

The `**Spec:**` path is repo-relative (S18-D7). The deferred rules apply only while the item is open: they compare each open record's `§` sections with the sections on the plan's `**Spec:**` line of the same spec, which is the item's `spec:` (S25-D16). The orchestrator runs `validate-plan` and returns findings once, so write the whole draft against this list.
~~~

#### planner-checks-text.test.mjs (Task 8 re-pins)

~~~js
function collectIds() {
  const ids = new Set()
  for (const name of ['plan-rules.mjs', 'plan-deferred.mjs', 'split-rules.mjs']) {
    const text = src(name)
    for (const m of text.matchAll(/(?:rule:\s*|add\(\s*)'([a-z][a-z0-9-]*)'/g)) ids.add(m[1])
    if (name === 'plan-rules.mjs' && text.includes('header-${label.toLowerCase()}')) {
      ids.add('header-goal')
      ids.add('header-spec')
    }
    if (name === 'split-rules.mjs') {
      for (const m of text.matchAll(/\['([a-z][a-z0-9-]*)',\s*'## /g)) ids.add(m[1])
    }
  }
  return ids
}

const para = section(planner, '**What validate-plan checks.**', '**Deferred records.**')

test('the paragraph says the Spec path is repo-relative and how the deferred check reads sections', () => {
  assert.match(para, /`\*\*Spec:\*\*` path is repo-relative/)
  assert.match(para, /deferred rules apply only while the item is open[^\n]*`\*\*Spec:\*\*` line[^\n]*item's `spec:`/)
})
~~~

Today's scan finds two composed forms only: `header-${label.toLowerCase()}` in `plan-rules.mjs` (added by hand) and the `['section-why-split', '## Why split']` table in `split-rules.mjs` (its `add(rule, …)` call passes a variable). S28-D14: "the test's id-collection regex is a source-text scan; a rule with a computed id other than the two composed forms would escape it". S28-D15: "planner.md says the deferred rules "apply only while the item is open"; plan-deferred.mjs skips only a closed item".

#### /step SKILL.md section 3 (Task 8 adds one clause)

~~~text
## 3. Owner decisions

For each `OPEN` entry under the plan's `## Owner decisions`, decide it yourself
and write it to the item's `## Decisions` as
`- <date> — ruling — <what>; why: <reason>; cost if wrong: <cost>`, and mark the
plan entry with the date. This does not stop the step. These do stop it, for the
owner: anything that spends money, deletes data outside the worktree, or
contradicts a spec's "decided" line.
~~~

#### .claude/rules/ file form and preflight

~~~text
.claude/rules/prompts.md begins:
---
paths:
  - "prompts/**"
  - "crates/cognition/**"
---

preflight-rules.mjs: const isRule = (p) => /^\.claude\/rules\/[^/]+\.md$/.test(p); rules files are scanned for backticked paths
(missing-path: a backticked path whose first segment exists but the path does not), and a rules file without paths:
frontmatter is rule-without-paths.
~~~

#### Test precedent: running the CLI against a temp root

~~~js
// validate-plan-deferred.test.mjs
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
const validate = (text, root) => {
  const file = put(mkdtempSync(join(tmpdir(), 'validate-plan-deferred-file-')), 'plan.md', text)
  const r = spawnSync(process.execPath, [CLI, file, '--root', root], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout }
}
~~~


### Task 1: Parse rules blocks and the Stages line

**Files:**
- Create: `.claude/tools/lib/spec-rules.mjs`
- Create: `.claude/tools/tests/fixtures/rules/spec-good.md`
- Test: `.claude/tools/tests/spec-rules.test.mjs`

**Interfaces:**
- Consumes: `outsideFences` from `lib/plan-rules.mjs` (Context).
- Produces: `parseSpecRules(specText) → { stages, blocks, rules, prose }` and `collapse(s)`, `sectionWithin(outer, inner)`, used by Tasks 2, 4, 5, 6, 7.
  - `stages`: `string[]` from the header's `**Stages:**` line (comma-split, trimmed, empty names dropped), or `null` when no such line sits before the first `## ` line outside fences.
  - `blocks`: `[{ section, line, group, rules, problems }]` in file order; `section` the innermost numbered section id above the heading (`'6'`, `'6.4'`) or `null`; `line` the heading's 1-based line; `group` the text after `Group: ` on the block's first non-blank line, else `null`; `problems` `[{ line, message }]` for block lines that are none of the forms.
  - `rules`: every rule of every block, in file order: `{ id: 'R3', n: 3, name, stage, provenance: 'owner'|'call'|'builder', section, retired: null | { date, reason }, clauses: [{ kind: 'When'|'Must'|'Never'|'Unless', text, sources: string[], line }], says: string[], line, problems: [{ line, message }] }`. A clause whose sources are missing or malformed is still listed and adds a problem.
  - `prose`: every line outside fences and outside rules blocks, joined with a space, then `collapse`d.
  - `collapse(s)`: runs of whitespace (newlines included) to one space, trimmed; non-string gives `''`.
  - `sectionWithin(outer, inner)`: true when `outer`'s dot parts are a prefix of `inner`'s (`'6'` within `'6.4'` true; `'5.1'` within `'5.12'` false; equal true); a leading `§` is ignored.

- [ ] **Step 1: Write the fixture and the failing tests.** `spec-good.md` is a small spec: a title, a header with `**Stages:** plan, run, merge` on its own line, `## 1. Intent` (prose only), `## 2. Lanes` with `### 2.1 One lane` whose prose holds two sentences wrapped across lines, then a `#### Rules` block (`Group:` line, a live `R1` with When, Never and Says, a live `R2` with Must, Unless and Says, sources `(§2.1)`, `(owner 2026-11-24)` and `(study: lanes; §2.1)`), `### 2.2 Retired` with a block holding a retired `R3` in the ruled form, and a fenced `~~~markdown` example holding a `#### Rules` block and a `**Stages:**` line that must be ignored. Tests in `spec-rules.test.mjs`: stages `['plan', 'run', 'merge']`; two blocks with sections `'2.1'` and `'2.2'` (the fenced one not counted); `R1`'s fields, clause kinds and sources exactly; `R3.retired` `{ date: '2026-12-01', reason: … }`; `prose` contains each Says sentence after `collapse` and does not contain the rule header lines; a block line `- stray text` added in a variant gives one block problem; a clause without a trailing source group gives one rule problem; `parseSpecRules(null)`, `parseSpecRules(42)` and `''` give `{ stages: null, blocks: [], rules: [], prose: '' }` without throwing; the real spec `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` gives `blocks.length === 0` and `stages === null`; `sectionWithin`'s three cases above.
- [ ] **Step 2: Run them and see them fail** (`node --test .claude/tools/tests/spec-rules.test.mjs`: the module does not exist).
- [ ] **Step 3: Implement `spec-rules.mjs`.** A header comment naming the grammar (the plan's Owner decisions: retired form, clause and Says forms, block ownership, Stages line) and "No IO, never throws". Walk `outsideFences(text)` once, tracking the innermost section with `/^## (\d+)\.(?:\s|$)/` and `/^### (\d+)\.(\d+)(?:[.\s]|$)/` (the `specSections` patterns); a line whose `trimEnd()` is `#### Rules` opens a block, any line matching `/^#{1,6}\s/` closes it. Inside a block: a blank line is skipped; the first non-blank line must be `Group: <text>` (else a problem, and the line is then read as below); a rule header (live or retired, regexes from the rulings) starts a rule; a two-space `  - <Kind>: …` line under a rule is a clause or Says; anything else is a block problem. A retired rule's sub-lines are kept as clauses but never produce problems. Wrap everything in `try` and return the empty shape on any exception.
- [ ] **Step 4: Run the tests and the full check** (Global Constraints); all pass.
- [ ] **Step 5: Commit** — `git add .claude/tools/lib/spec-rules.mjs .claude/tools/tests/spec-rules.test.mjs .claude/tools/tests/fixtures/rules/spec-good.md && git commit -m "S29 T1: parse a spec's #### Rules blocks and Stages line"`

### Task 2: Spec checks and `validate-plan --rules`

**Files:**
- Modify: `.claude/tools/lib/spec-rules.mjs`
- Modify: `.claude/tools/validate-plan.mjs`
- Create: `.claude/tools/tests/fixtures/rules/spec-bad.md`
- Test: `.claude/tools/tests/spec-rules-check.test.mjs`
- Test: `.claude/tools/tests/validate-plan-rules.test.mjs`

**Interfaces:**
- Consumes: `parseSpecRules`, `collapse` (Task 1).
- Produces: `checkSpecRules(specText) → [{ rule, message }]` with rule ids `rule-format`, `rule-stage`, `rule-id`, `rule-quote`; `[]` when the spec has no rules block. CLI: `validate-plan.mjs --rules <spec.md>` prints `- ✗ <rule> — <message>` lines and exits 0 (none), 1 (findings) or 2 (usage error, unreadable spec). `--rules` with `--split` or with a plan argument is a usage error.

- [ ] **Step 1: Write the failing tests.** `spec-rules-check.test.mjs`: `checkSpecRules` on `spec-good.md` is `[]`; on a spec with no block (and on the real pipeline spec) `[]` even with a `**Stages:**` line absent; then one variant of `spec-good.md` per finding, each asserting the exact rule ids returned: `rule-format` for a block problem, a missing `Group:` line, a second block in `2.1`, a block above every numbered heading, a name of one word and one of six words, a rule with no Must or Never, a live rule with no Says and one with two, a clause without a source and one with source `(see above)`; `rule-stage` for no `**Stages:**` line and for a live rule with `stage: deploy` (and none for `stage: always`, none for a retired rule with an unknown stage); `rule-id` for two `R2` (one of them retired still counts) and for ids R1, R2, R4 ("missing R3"); `rule-quote` for a Says one word off from the prose, none when the prose wraps the same sentence across two lines, none for a retired rule whose Says is gone from the prose, and a Says that appears only inside a fence or only inside the block itself is a finding. `spec-bad.md` holds one instance of each of the four checks; the CLI test (`validate-plan-rules.test.mjs`, spawnSync as in Context) asserts exit 1 and one line per rule id on it, exit 0 with empty stdout on `spec-good.md` and on the real spec, exit 2 for `--rules` with no path, `--rules a.md --split b.md`, `plan.md --rules a.md` and a missing file.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.** In `spec-rules.mjs` add `checkSpecRules`: return `[]` when `blocks.length === 0`; otherwise map block and rule problems and the structural checks to `rule-format`, the Stages checks to `rule-stage`, duplicates and gaps over all ids (live and retired) to `rule-id` (gap message `ids must run R1..R<max> without gaps; missing R<k>, … (rules are retired, never deleted)`), and each live rule's `collapse(says)` not found in `prose` to `rule-quote`. Messages name the rule id and the 1-based line. Write every id literally (`rule: 'rule-format'`). In `validate-plan.mjs`: `parseArgs` accepts `--rules <path>` once (sets `opts.rules`), rejects it with `--split` or a positional file; `main` reads the spec (exit 2 with a `validate-plan: cannot read` line on failure), prints `checkSpecRules` findings, returns 0 or 1. Extend the header comment with the `--rules` line and the module that holds the rules. Change `USAGE` to name `--rules <spec.md>` only if no test pins its exact text (grep `usage:` in `.claude/tools/tests/` first; if one does, leave `USAGE` as is and say so in the report).
- [ ] **Step 4: Run the tests and the full check**; all pass.
- [ ] **Step 5: Commit** — `git add .claude/tools/lib/spec-rules.mjs .claude/tools/validate-plan.mjs .claude/tools/tests/fixtures/rules/spec-bad.md .claude/tools/tests/spec-rules-check.test.mjs .claude/tools/tests/validate-plan-rules.test.mjs && git commit -m "S29 T2: validate-plan --rules checks rule-format, rule-stage, rule-id, rule-quote"`

### Task 3: Parse a plan's Rule trace and Readings

**Files:**
- Create: `.claude/tools/lib/plan-trace.mjs`
- Test: `.claude/tools/tests/plan-trace.test.mjs`

**Interfaces:**
- Consumes: `outsideFences` from `lib/plan-rules.mjs`.
- Produces, used by Task 4:
  - `planTrace(planText) → { present, rows: [{ task: number|null, cell, ids: string[], line }], problems: [{ line, message }] }`: `present` when a `### Rule trace` line (trimmed at the end) exists outside fences; the section runs to the next level 1 to 3 heading outside fences. The first `|` row must be the header `| Task | Rules |` (cells trimmed, case-sensitive) and the next a separator (cells of `-` and `:` only); otherwise one problem. Each later `|` row gives `task` (the integer of `<n>` or `Task <n>`, else `null` with the raw `cell` kept) and `ids` (the rules cell split on commas, trimmed, empty tokens dropped, tokens kept as written, ranges included). Lines not starting `|` are prose.
  - `planReadings(planText) → { present, lines: [{ id, kind: 'reading'|'ruling'|'no task', text, line }], none, problems }`: section `### Readings` as above; a `- ` line is `- R<n> reading: <text>`, `- R<n> ruling: <text>`, `- R<n> no task: <text>` or `- none` (alone); any other `- ` line, or `- none` beside other lines, is a problem.
  - Both pure, never throw; non-string input gives `present: false` and empty lists.

- [ ] **Step 1: Write the failing tests**: a plan with both sections before `### Context` parses rows `{ task: 1, ids: ['R1', 'R4'] }` and `{ task: 2, ids: ['R2'] }` from `| 1 | R1, R4 |` and `| Task 2 | R2 |`; a row `| x | R1 |` gives `task: null`; `| 3 | R1-R3 |` keeps `ids: ['R1-R3']`; a wrong header gives one problem; Readings gives the three kinds with their text; `- none` alone gives `none: true`; `- R5 maybe: x` gives a problem; both headings inside a `~~~` fence give `present: false`; a plan with neither gives `present: false` for both; `null` input does not throw.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement `plan-trace.mjs`** with a header comment stating the forms (the plan's trace and readings ruling) and "No IO, never throws".
- [ ] **Step 4: Run the tests and the full check**; all pass.
- [ ] **Step 5: Commit** — `git add .claude/tools/lib/plan-trace.mjs .claude/tools/tests/plan-trace.test.mjs && git commit -m "S29 T3: parse a plan's Rule trace and Readings"`

### Task 4: Plan trace checks

**Files:**
- Modify: `.claude/tools/lib/plan-trace.mjs`
- Test: `.claude/tools/tests/plan-trace-check.test.mjs`

**Interfaces:**
- Consumes: `planTrace`, `planReadings` (Task 3); `planTasks` from `lib/plan-rules.mjs`; rule objects as `parseSpecRules` returns them (Task 1).
- Produces: `checkPlanTrace(planText, { rules, inScope, scopeNote }) → [{ rule, message }]`, rule ids `trace-missing`, `trace-task`, `trace-unknown`, `trace-untraced`, `reading-id`. `rules`: every rule of the spec (live and retired); `inScope`: the live rules in scope (Task 5 computes it; the caller passes all live rules when there is no scope); `scopeNote`: an optional string appended to each `trace-untraced` message (Task 5 passes `scope: all rules (part not found)`). Empty `rules` gives `[]`. Never throws.

- [ ] **Step 1: Write the failing tests.** Fixture rules built with `parseSpecRules` on `fixtures/rules/spec-good.md` (live R1, R2; retired R3). Cases, each asserting the exact ids returned: a plan with two tasks, rows `| 1 | R1 |` and `| 2 | R2 |` and Readings `- none` gives `[]`; no `### Rule trace` gives `trace-missing` (and no other trace id); no `### Readings` gives `trace-missing`; a task with no row, a row with an empty rules cell, a row for Task 5 in a two-task plan, two rows for Task 1, a row `| x | R1 |` each give `trace-task`; a cited `R9`, a cited retired `R3` and a cited `R1-R2` each give `trace-unknown`; R2 neither cited nor read gives `trace-untraced`, and does not once `- R2 no task: covered by S30` is present; R2 out of scope (`inScope` = [R1]) and uncited gives nothing; a reading `- R9 reading: x` and a malformed `- R2 maybe: x` give `reading-id`, while `- R3 ruling: …` (retired) gives nothing; `scopeNote` appears in the `trace-untraced` message; `rules: []` gives `[]` for any plan.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement `checkPlanTrace`** in `plan-trace.mjs` by the plan's ruling "What each trace check covers"; when the Rule trace section is missing, emit `trace-missing` and skip `trace-task` and `trace-untraced` (they would repeat it). Ids written literally.
- [ ] **Step 4: Run the tests and the full check**; all pass.
- [ ] **Step 5: Commit** — `git add .claude/tools/lib/plan-trace.mjs .claude/tools/tests/plan-trace-check.test.mjs && git commit -m "S29 T4: trace-missing, trace-task, trace-unknown, trace-untraced, reading-id"`

### Task 5: A child's scope, and the plan checks in validate-plan

**Files:**
- Create: `.claude/tools/lib/rule-scope.mjs`
- Modify: `.claude/tools/validate-plan.mjs`
- Test: `.claude/tools/tests/rule-scope.test.mjs`
- Test: `.claude/tools/tests/validate-plan-rules.test.mjs`

**Interfaces:**
- Consumes: `parseProposal` from `lib/split-rules.mjs` (import only), `sectionWithin` and `parseSpecRules` (Task 1), `checkPlanTrace` (Task 4), `loadItems` from `lib/backlog-load.mjs`, `planItemId` already in `validate-plan.mjs`.
- Produces:
  - `partCovers(proposalText, itemId) → string[] | null`: the `covers` of the first part whose `becomes` is `{ kind: 'item', id: itemId }`; `null` when none or on any error.
  - `rulesInScope(rules, covers) → Rule[]`: the live rules (`retired === null`); with `covers` an array, only those whose `section` is non-null and `sectionWithin(c, section)` for some `c` in `covers`; `covers === null` gives every live rule.
  - In `validate-plan.mjs` plan mode, a third findings source `ruleFindings(text, root)` after `deferredFindings`: it returns `[]` unless the plan's item is found without errors, its `status` is not `closed`, its `spec:` is relative without `..` and reads from `root`, and `parseSpecRules(spec).blocks.length > 0`. Then: when the item has a `parent:`, read the parent item's `split:` (same path guards) and `partCovers(proposal, id)`; any step failing gives `covers = null` and `scopeNote = 'scope: all rules (part not found)'`; no `parent:` gives `covers = null` and no note. Return `checkPlanTrace(text, { rules, inScope: rulesInScope(rules, covers), scopeNote })`. Wrapped in `try`: any exception gives `[]`.

- [ ] **Step 1: Write the failing tests.** `rule-scope.test.mjs`: `partCovers` on the real `docs/superpowers/plans/2026-11-24-pipeline-from-studies-split.md` with `'S29'` gives `['6']` and with `'S99'` gives `null`; on `null` text gives `null`; `rulesInScope` with covers `['6']` keeps a rule in `6.4`, with `['5.1']` drops one in `5.12`, drops retired rules, and with `null` keeps every live rule. `validate-plan-rules.test.mjs` gains CLI cases on a temp root (items, spec, proposal written by the test, as in Context): an open item whose spec has rules and a plan without `### Rule trace` prints a `trace-missing` line, exit 1; the same with a full trace and `- none` readings prints no trace line; the same item `closed` prints no trace line; an item whose spec has no rules block, and one whose `spec:` file is missing, print no trace line; a child item (`parent: P1`, the parent's `split:` proposal with `**Becomes:** C1` on a part covering `§2`) whose spec has rules in §2.1 and §3.1 is asked only about the §2.1 rule; the same child with the parent lacking `split:` is asked about both, and the message carries `scope: all rules (part not found)`.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement `rule-scope.mjs`** (pure, header comment naming the ruling "A child's scope comes from its parent's split: proposal") **and `ruleFindings`** in `validate-plan.mjs`; extend its header comment with the line "The plan's ### Rule trace and ### Readings are checked by lib/plan-trace.mjs when the item's spec has rules (lib/spec-rules.mjs)".
- [ ] **Step 4: Run the tests and the full check**; all pass.
- [ ] **Step 5: Commit** — `git add .claude/tools/lib/rule-scope.mjs .claude/tools/validate-plan.mjs .claude/tools/tests/rule-scope.test.mjs .claude/tools/tests/validate-plan-rules.test.mjs && git commit -m "S29 T5: validate-plan checks a plan's rule trace, scoped to a child's part"`

### Task 6: Compatibility on the real files

**Files:**
- Test: `.claude/tools/tests/rules-compat.test.mjs`

**Interfaces:**
- Consumes: the CLI (Tasks 2 and 5), `parseSpecRules` and `checkSpecRules` (Tasks 1 and 2), the real `docs/superpowers/plans/` and `docs/superpowers/specs/` of the worktree.
- Produces: the evidence for spec §6.8 and §3's "existing plans, proposals … pass unedited".

- [ ] **Step 1: Write the test.** `const NEW = ['rule-format', 'rule-stage', 'rule-id', 'rule-quote', 'trace-missing', 'trace-task', 'trace-unknown', 'trace-untraced', 'reading-id']`. For every `*.md` in `docs/superpowers/plans/` not ending `-split.md`: run `validate-plan.mjs <plan>` with `--root` the worktree root (from `import.meta.url`) and assert no stdout line starts `- ✗ <id> ` for an id in `NEW` (other findings, such as deferred ones that move with live records, are not this test's concern). For every `*-split.md`: run with `--split` and assert the same. For every `*.md` in `docs/superpowers/specs/`: `--rules` exits 0 with empty stdout (a correct rules spec passes this too, so the test survives the first spec with rules). For `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` by name only: `parseSpecRules(text).blocks.length === 0` (its fenced `#### Rules` example is the case that matters). Name the counts of files read in the test titles' assertions (at least one plan, one proposal, one spec, so an empty glob fails).
- [ ] **Step 2: Run it**; it passes on the tree as Tasks 1 to 5 left it. If any file fails, stop and report it (a failure means a check is not additive); do not edit the file.
- [ ] **Step 3: Run the full check**; all pass.
- [ ] **Step 4: Commit** — `git add .claude/tools/tests/rules-compat.test.mjs && git commit -m "S29 T6: existing plans, proposals and specs give no rule or trace finding"`

### Task 7: Authoring guidance in `.claude/rules/`

**Files:**
- Create: `.claude/rules/spec-rules.md`
- Test: `.claude/tools/tests/rules-text.test.mjs`

**Interfaces:**
- Consumes: `parseSpecRules`, `checkSpecRules` (Tasks 1 and 2); the rulings on forms.
- Produces: the guidance file the spec author follows (§6.7: "Authoring guidance goes in a `.claude/rules/` file"); `rules-text.test.mjs`, extended by Tasks 8 and 9.

- [ ] **Step 1: Write the failing test.** `rules-text.test.mjs` reads `.claude/rules/spec-rules.md` and asserts: frontmatter `paths:` lists `"docs/superpowers/specs/**"`; the text names `#### Rules`, `**Stages:**`, `Group:`, `When`, `Must`, `Never`, `Unless`, `Says`, `[owner]`, `[call]`, `[builder]`, `always`, `retired`, `validate-plan.mjs --rules`; it has exactly one `~~~markdown` fence, and that fence's body, taken as a spec, gives `checkSpecRules(body)` deepEqual `[]` and `parseSpecRules(body)` at least two live rules and one retired rule.
- [ ] **Step 2: Run it and see it fail.**
- [ ] **Step 3: Write `spec-rules.md`.** Frontmatter `paths:` `- "docs/superpowers/specs/**"`. Then short rules, each one line: where a block goes (the end of a work section, one per section, a level-4 heading so it never becomes a coverage unit); the `**Stages:**` line on its own line in the header, before the first `## ` heading; the rule header, clause and Says forms and the `Group:` line (the plan's rulings, verbatim forms); every clause names its set (quantifiers: "every ancestor whose children are all closed", not "the parent"; §6.2); every clause ends with its source; Says is the spec's own sentence quoted exactly, present in the prose outside the block (wrapping does not matter, markup does); ids are `R<n>`, one append-only sequence per spec; a rule that no longer holds is retired in the ruled form, never deleted or renumbered; run `node .claude/tools/validate-plan.mjs --rules <spec>` before asking for approval; the owner approves the rules with the spec, and only the owner changes one. Then the `~~~markdown` example: a mini-spec with a `**Stages:**` line, one numbered section whose prose holds each Says, and a block with two live rules (one `[owner]`) and one retired. Backticked paths in the file must exist (preflight's `missing-path`); use `<spec>` placeholders, not invented paths.
- [ ] **Step 4: Run the test and the full check** (preflight must stay clean); all pass.
- [ ] **Step 5: Commit** — `git add .claude/rules/spec-rules.md .claude/tools/tests/rules-text.test.mjs && git commit -m "S29 T7: authoring guidance for a spec's rules"`

### Task 8: Planner text, the `[owner]` stop and the rule list

**Files:**
- Modify: `.claude/agents/planner.md`
- Modify: `.claude/skills/step/SKILL.md`
- Modify: `.claude/tools/tests/planner-checks-text.test.mjs`
- Test: `.claude/tools/tests/rules-text.test.mjs`

**Interfaces:**
- Consumes: the nine rule ids (Tasks 2 and 4); the forms from the rulings; planner.md's paragraphs and the test in Context.
- Produces: planner duties "when the spec has rules"; `/step` section 3's stop on an `[owner]` ruling; a rule list that cannot drift (S28-D14); the deferred wording fixed (S28-D15).

- [ ] **Step 1: Write the failing tests.** `planner-checks-text.test.mjs` (re-pins, exact): `collectIds` scans `plan-rules.mjs`, `plan-deferred.mjs`, `split-rules.mjs`, `spec-rules.mjs`, `plan-trace.mjs`; `PLAN_IDS` gains the five trace ids; a new `RULES_IDS = ['rule-format', 'rule-stage', 'rule-id', 'rule-quote']` joins the expected set and the backticked-names test; a new test fails when any of the five modules has a `rule:` or `add(` followed by something other than a quote, except the two known forms (the `header-${label.toLowerCase()}` template in `plan-rules.mjs` and `add(rule,` in `split-rules.mjs`), so a third composed form fails loudly (S28-D14); before writing it, run the scan on today's five modules: any non-literal form other than those two is a stop-and-report, not an addition to the allow-list; the third test's regex changes only its opening words, from `deferred rules apply only while the item is open` to `deferred rules apply unless the item is closed` (S28-D15). `rules-text.test.mjs` gains: planner.md has a `**Rules.**` paragraph between `**Deferred records.**` and `**Split proposal format.**` naming `when the spec has rules`, `### Rule trace`, `| Task | Rules |`, `### Readings`, `reading:`, `ruling:`, `no task:`, `- none`, `[owner]`, `OPEN`, `no ranges`; the **Plan format** paragraph names `### Rule trace` and `### Readings` before `### Context`; the validate-plan paragraph names `--rules` and says the trace checks run when the spec has rules and the item is not closed; SKILL.md section 3 (between `## 3. Owner decisions` and `## 4. Tasks`) contains `[owner]` rule and `### Readings`.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Edit the text.** planner.md: the **Plan format** bullet on sections adds "when the spec has rules, `### Rule trace` and `### Readings` before `### Context`"; the **What validate-plan checks.** paragraph gains a "Spec (`validate-plan.mjs --rules <spec>`):" line with the four `rule-*` ids and a "Trace (plan mode, when the item's spec has at least one `#### Rules` block and the item is not closed):" line with the five ids, each with a short meaning in the paragraph's style; its deferred sentence reads "The deferred rules apply unless the item is closed: …" (rest unchanged). New `**Rules.**` paragraph: when the spec has rules, write the trace table (one row per task, ids written out, no ranges, at least one id per row) and Readings (the three forms, or `- none`); a child step traces only the live rules under its part's sections (from the parent's `split:` proposal); a rule no task builds gets `- R<n> no task: <reason>`; a departure is `- R<n> ruling: <reason>` and, when the rule is `[owner]`, also an `OPEN` entry under `## Owner decisions` naming the rule, which stops the step at `/step` section 3; you never edit a rule (the spec is the owner's). SKILL.md section 3: the stop list becomes "anything that spends money, deletes data outside the worktree, contradicts a spec's "decided" line, or departs from an `[owner]` rule (a `- R<n> ruling:` line in the plan's `### Readings` on a rule marked `[owner]`)." Grep `.claude/tools/tests/` for pins on the changed sentences before editing; any other pin that would move is a stop, not a re-pin.
- [ ] **Step 4: Run the tests and the full check**; all pass.
- [ ] **Step 5: Commit** — `git add .claude/agents/planner.md .claude/skills/step/SKILL.md .claude/tools/tests/planner-checks-text.test.mjs .claude/tools/tests/rules-text.test.mjs && git commit -m "S29 T8: planner traces rules; an [owner] ruling stops the step; the rule list covers the new modules"`

### Task 9: Reviewer text: the `rule:` tag and trace truth

**Files:**
- Modify: `.claude/agents/reviewer.md`
- Test: `.claude/tools/tests/rules-text.test.mjs`

**Interfaces:**
- Consumes: `readReview` from `lib/unit-record.mjs`, `ledgerMeasures` from `lib/ledger-measures.mjs` (Context); the tag-order ruling.
- Produces: the reviewer duties of §6.5 "when the plan's spec has rules"; the Branch review contract list with `amend` (S28-D3).

- [ ] **Step 1: Write the failing tests** in `rules-text.test.mjs`: reviewer.md has a `**Rules.**` paragraph immediately before `**Marker.**` naming `when the plan's spec has rules`, `— rule: <R<n>|none> — check: <hard|soft>`, `### Rule trace`, `trace` and `important`; its first backticked example ending `— check: soft` that contains `rule: R`, filled (placeholders replaced as `fill` in `step-unit-text.test.mjs` does), read by `readReview('## Findings\n' + line)` gives one finding with `check: 'soft'`, and `ledgerMeasures({ reviews: [line] }).findings.withRuleId === 1`; the trace-truth example `- trace R<n>: … — rule: R<n> — check: soft` reads the same way; the **Branch review.** paragraph's contract list names `amend` between `fault` and `summary`; the existing **Checks.** paragraph is unchanged (its text equals the Context excerpt).
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Edit reviewer.md.** New `**Rules.**` paragraph before `**Marker.**`: when the plan's spec has rules (the plan has a `### Rule trace`), every finding in a task, branch or fix-wave review ends `— rule: <R<n>|none> — check: <hard|soft>`, the rule the finding breaks or `none`, `check:` last (example `- <finding> — rule: R3 — check: soft`); check the task's trace row is true: each rule the row cites is one the diff builds or keeps, and a cited rule the diff does not build is an `important` finding `- trace R<n>: <what the diff does not build> — rule: R<n> — check: soft`; the branch review checks every row. When the spec has no rules, findings keep the `— check:` tag alone. **Branch review.**: the contract list in parentheses gains `amend` between `fault` and `summary` (S28-D3). Leave every existing example and the `output-contract:` line byte-identical; grep the tests for pins on the Branch review sentence first.
- [ ] **Step 4: Run the tests and the full check**; all pass.
- [ ] **Step 5: Commit** — `git add .claude/agents/reviewer.md .claude/tools/tests/rules-text.test.mjs && git commit -m "S29 T9: reviewer tags findings with rule: and checks the trace row"`
