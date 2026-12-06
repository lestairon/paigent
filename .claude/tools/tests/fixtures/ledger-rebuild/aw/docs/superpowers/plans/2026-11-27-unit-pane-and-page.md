# Unit Pane and Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework the unit pane and page from the owner's 2026-11-26 QA and bring the summary row back if the §10.1 acceptance re-run passes: rows in the owner's order of reading (why, what changed, then safe), the safe row reading every full-check shape the reviews write (S31-D19), carried minors that a record or a later fix wave settled no longer shown as open (S31-D20), the hidden-summary notice once on the step pane (S20-D8), one shared rhythm and a readable brief (S20-D4, S20-D3), Changed with its totals first and History as a plain list (S20-D5, S20-D6), a back control (S20-D7), fix summaries that stand alone (S31-D18), and the S18 trial re-run on S19 (S31-D23).

**Architecture:** Pure pane data stays in `.claude/tools/lib/unit-pane.mjs` and `.claude/tools/lib/unit-record.mjs`; `.claude/tools/backlog-view/routes.mjs` feeds them; `.claude/tools/backlog-view/static/app.js` and `style.css` draw them (presentation-only changes such as collapsing and cutting live there, so the pane data and its pinned tests hold). `server.mjs --pane` gains a `--show-summary` switch for the re-run dump. One sentence in `.claude/skills/step/SKILL.md` makes a fix's summary stand alone. The re-run reuses S31's committed questions and references. No world code, no cargo, no economy code.

**Tech Stack:** Node 24 ESM, `node:test` and `node:assert/strict`, browser DOM APIs in `app.js`, no dependencies.

**Spec:** `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` §7.2, §7.4, §10.1

**Backlog item:** S44

## Owner decisions

- 2026-11-26 — owner — the order of reading is why, what changed, then safe (S33 `## Scope`, "Order of reading: spec §7.2 shows safe before changed; the owner's order is why, what changed, then safe (study I7)"; split v1 approved 2026-11-27, P2 outline "Pane rows in the owner's order of reading … with spec §7.2's list edited to match"). Task 1 swaps §7.2's items 4 and 5 and the `paneRows` order in one commit, so the spec and the pane agree.
- 2026-11-27 — ruling (planner) — Task 1 re-pins the row order against spec §3's "Existing … tests pass unedited": `tests/unit-pane-rows.test.mjs:21` `ORDER` becomes `['name', 'summary', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links']`, and `tests/backlog-view-unit.test.mjs:137-138`'s list becomes `['name', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links']`. Grounds: the owner's order above cannot hold while those pins hold. Only the order literals change. Cost if wrong: two literals and one `paneRows` swap.
- 2026-11-27 — ruling (planner) — §5.11 (owner) says a fix's summary "replaces the task's summary in the human view". The S19 re-run lost most of M1 because S19's after-fix blocks open "as in S19/T<n>", pointing at the block they replace. This plan keeps §5.11: the pane still shows only a task's last `## Summary`. The fix is on the writer's side. Task 8 adds to SKILL.md **Fix waves.** that a fix's summary stands alone (it restates the task's own end state in full and never points at the block it replaces). It also rewrites S19's four after-fix blocks under that rule, reviewed before the re-run uses them. Why: showing both blocks would depart from an owner rule; a self-contained replacement is what §5.11 already implies. Cost if wrong: if the owner wants both blocks shown, a later step adds the earlier block as a collapsed line; the rewritten blocks stay valid inputs.
- 2026-11-27 — ruling (planner) — S31-D20 ("a carried minor closed by a later fix wave shows as closed"). A carried minor is **settled** in one of two cases, and a settled minor no longer overrides `open:`/`safe:`. It stays listed, with its evidence:
  - (a) Closed: the step item's deferred record whose `from:` is that minor's ledger line (same path and line) is `dismissed` or `taken by`. The line reads "minor (carried, closed: <id> <state>)".
  - (b) Changed by a later fix: a fix wave's commits are attributed to the minor's task (`attributeCommits`, §5.11). The line reads "minor (carried; fix wave <w> later changed T<n>'s files): …" and links that wave's review, or else its report.
  Text matching against fix reports is not used (it would be fitted to S19, the acceptance subject). Why: (a) is the pipeline's own closure channel. (b) is the only recorded evidence a ledger like S19's has, and it is worded as evidence, not as a claim that the minor was fixed. Cost if wrong: an unfixed minor of a task a fix wave touched stops overriding; it is still shown, with the fix wave named.
- 2026-11-27 — ruling (planner) — S31-D19: the strict `full check: <value>` line keeps priority, so every review that has one reads exactly as today (all existing pins hold). Only when a review has no strict line does the loose reading apply, and then the last full-check mention wins (Task 2 gives the grammar). `safeOf`'s `hard` gains the value `not recorded` for a mention it cannot read, following §7.2's "Missing data shows as 'not recorded', never as a pass". A strict value that is neither `EXIT=<n>` nor starts with `not run` also reads `not recorded` (today it reads `not run`; no test pins that case). Cost if wrong: a review shape outside the grammar reads `not recorded`, never a pass.
- 2026-11-27 — ruling (planner) — the re-run (Tasks 9 and 10):
  - It reuses S31's committed `questions.md` and `answers-full.md` (written before any summary, b1e4519).
  - It reuses S31's reviewed blocks, with Task 8's reviewed standalone blocks in place of the four after-fix blocks.
  - It reuses `m5-briefs.md`: the briefs carry pre-fix sibling blocks, which Task 8 does not change. The judge scores M5 again on them.
  - The answerer is a general-purpose agent: S19 edited the "Working in scripts" text of all four project agents, so none of them is neutral (the judge's note in `results.md`).
  - Merging S44 does not depend on the re-run passing: a fail keeps `SUMMARY_ROW = false`, and the step pane's notice links the new results.
  Cost if wrong: one more re-run.
- 2026-11-27 — ruling (planner) — 10 tasks, one more than the proposal's estimate of 9. Task 8 (standalone fix summaries) is the M1 cause that `results.md` and S31-D23 name and the outline left out. S20-D3 and S20-D4 share Task 5, and S20-D5 and S20-D6 share Task 6, because each pair edits the same rules in `style.css` and `app.js`.
- 2026-11-27 — ruling (planner) — Task 8 edits SKILL.md (one sentence in **Fix waves.**) and takes S31-D18, though split v1 put neither in P2's record set (SKILL.md wording is P3's, S45). Why: the 2026-11-26 re-run's main M1 cause is on the writer's side (after-fix blocks that point at the block they replace), so P2's acceptance re-run (§10.1) cannot test the pane fairly until a stand-alone rule exists and S19's after-fix blocks are rewritten under it. The added sentence leaves every other SKILL.md sentence to S45. Cost if wrong: S45 rewords or moves one sentence, and S31-D18's disposition moves back to S45.

## Global Constraints

- Work only in the worktree `/home/lestairon/projects/agent-world/.worktrees/S44-unit-pane-and-page`, branch `step/S44-unit-pane-and-page`. Tooling only: dependency-free Node; no world code, no cargo, no economy code.
- The view reads only through the S17 allowlist (`lib/view-paths.mjs`); no new server route writes anything; the page keeps S17's no-writes test.
- `app.js` inserts HTML only through the two existing `setRendered` calls (`tests/backlog-view-static-unit.test.mjs` counts two calls and one `innerHTML`); every new string goes through `el()`/`textContent`.
- `paneRows` keeps one row object per row name, in the order Task 1 sets, and never throws; `paneText` keeps its format. Presentation (collapse, cut, skipping an empty row) is done in `app.js`, not in the pane data.
- `SUMMARY_ROW` stays declared once as `export const SUMMARY_ROW = true|false` (`tests/unit-pane-summary.test.mjs:147-150`); only Task 10 may change its value, and only on a judged pass.
- `HIDDEN_RESULTS` keeps its value (`tests/unit-pane-rows.test.mjs:172` pins it); the new results are reached from a pointer line at the top of that file.
- The spec is the owner's: only Task 1 edits it, and only §7.2's numbered list (items 4 and 5 swapped and renumbered).
- Existing tests pass unedited, except the two order literals in Task 1 (Owner decisions). New tests go in new files. If any other existing assertion fails, stop and report BLOCKED with the assertion; do not edit it.
- Nothing under S19's real ledger, item or plan changes; the re-run works in a clone.
- Full check before each commit, from the worktree root, all exit 0:
  - `node --test '.claude/tools/tests/*.test.mjs'`
  - `node .claude/tools/backlog-check.mjs --check`
  - `node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-11-27-unit-pane-and-page.md`
  - The "no writes" server tests can flake on temp-repo `.git` churn (S43-D3). A failure that names `.git/objects/maintenance.lock` (or another `.git/` path) in a no-writes listing is re-run once; any other failure is a failure.

## Review Focus

1. Task 2's grammar: the strict line still wins wherever it exists (the s27 fixtures and every `new/` fixture keep their values). All five S19 shapes read `pass`. A mention with no exit code reads `not recorded`, never `pass`. `exitCode 1` in a shell-verification bullet is not a full-check mention.
2. Task 3: a minor is settled only by (a) an exact `from:` path-and-line join to a dismissed or taken record, or (b) fix-wave commits attributed to its task. A minor with `task: null` (the old `Deferred minors:` line) is settled only by (a). Check both on a fixture that is not S19's.
3. Task 4: the notice shows on a step pane only; task, criterion and part panes keep a summary row with no lines, which `app.js` does not draw; `--show-summary` changes only the `--pane` dump.
4. Tasks 5 to 7 are visual. The page tests read only source text (S31-D13), so the reviewer checks the CSS and DOM code by reading it. A walk through the page in a browser is the owner's, and the step report asks for it.
5. Task 8's rewritten blocks: each one stands alone (it restates its task's own end state and contains no "as in"). The reviewer checks them against S19's reports, reviews, diffs and commits only, by reviewer.md's summary rules, and reads none of the re-run's scoring files (Task 8 lists them). Neither this plan nor the writer's sources name which facts the re-run scores.
6. Tasks 9 and 10: the procedure follows the same rules as S31's, and the judge built and reviewed none of the blocks. Task 10 changes `SUMMARY_ROW` only on a judged pass at 7 of 10, no misleading `open`/`safe` line, and no loss in M5.

## Deferred records

- S32-D1 — left — `.claude/tools/lib/orchestrator-measures.mjs`, `.claude/tools/tests/orchestrator-measures.test.mjs` not edited here (shares a directory with this plan's files)
- S32-D2 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here (shares a directory with this plan's files)
- S32-D3 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here (shares a directory with this plan's files)
- S32-D4 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here (shares a directory with this plan's files)
- S32-D7 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here (shares a directory with this plan's files)
- S32-D11 — left — `.claude/tools/lib/spawn-wait.mjs` not edited here (shares a directory with this plan's files)
- S32-D12 — left — S33 part P3 (S45) takes it
- S32-D13 — left — `.claude/tools/tests/step-orchestrator-text.test.mjs` not edited here (shares a directory with this plan's files)
- S32-D18 — left — `.claude/tools/tests/step-resume.test.mjs` not edited here (shares a directory with this plan's files)
- S32-D19 — left — S33 part P3 (S45) takes it
- S32-D20 — left — `.claude/tools/tests/step-measures-text.test.mjs` not edited here (shares a directory with this plan's files)
- S32-D21 — left — S33 part P4 (S46) disposes of it
- S32-D22 — left — S33 part P3 (S45) takes it
- S32-D23 — left — S33 part P3 (S45) takes it
- S30-D1 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` not edited here (shares a directory with this plan's files)
- S30-D2 — left — `.claude/tools/lib/rules-pane.mjs` not edited here (shares a directory with this plan's files)
- S30-D3 — left — `.claude/tools/lib/rules-pane.mjs` not edited here (shares a directory with this plan's files)
- S30-D4 — left — `.claude/tools/lib/rules-pane.mjs` not edited here (shares a directory with this plan's files)
- S30-D5 — left — `.claude/tools/lib/rules-pane.mjs` not edited here (shares a directory with this plan's files)
- S30-D6 — left — Task 5 restyles the unit pane's sections and the file body; the rules pane's reuse of `.row` is not changed
- S30-D7 — left — Task 5 adds no tree badge styles; the `rules` badge colour is not changed here
- S30-D8 — left — `.claude/tools/lib/view-rules.mjs` not edited here (shares a directory with this plan's files)
- S28-D1 — left — Task 1 edits only §7.2's numbered list; §5.5's long line is not touched
- S28-D2 — left — `.claude/tools/tests/step-read-ahead-text.test.mjs` not edited here (shares a directory with this plan's files)
- S28-D4 — left — §8.3 is not edited here; Task 1 edits only §7.2's numbered list
- S28-D5 — left — `.claude/tools/tests/step-unit-text.test.mjs` not edited here (shares a directory with this plan's files)
- S28-D6 — left — S33 part P3 (S45) takes it
- S28-D7 — left — S33 part P3 (S45) takes it
- S28-D8 — left — `.claude/tools/lib/context-pack.mjs` not edited here (shares a directory with this plan's files)
- S28-D9 — left — `.claude/tools/lib/context-pack.mjs` not edited here (shares a directory with this plan's files)
- S28-D10 — left — `.claude/tools/lib/context-pack.mjs` not edited here (shares a directory with this plan's files)
- S28-D11 — left — S33 part P3 (S45) takes it
- S18-D5 — left — S33 part P4 (S46) disposes of it
- S26-D1 — left — `.claude/tools/tests/step-lanes-text.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D2 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D3 — left — `.claude/tools/tests/step-lanes-text.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D4 — left — S33 part P3 (S45) takes it
- S26-D5 — left — `.claude/tools/tests/step-lanes-text.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D6 — left — S33 part P3 (S45) takes it
- S26-D7 — left — `.claude/tools/tests/step-lanes-text.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D8 — left — `.claude/tools/tests/step-lanes-text.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D9 — left — `.claude/tools/tests/step-lanes-text.test.mjs` not edited here (shares a directory with this plan's files)
- S26-D10 — left — S33 part P3 (S45) takes it
- S26-D11 — left — S33 part P3 (S45) takes it
- S26-D12 — left — S33 part P3 (S45) takes it
- S26-D13 — left — S33 part P3 (S45) takes it
- S26-D14 — left — S33 part P3 (S45) takes it
- S29-D1 — left — `.claude/tools/lib/spec-rules.mjs`, `.claude/tools/tests/spec-rules.test.mjs` not edited here (shares a directory with this plan's files)
- S29-D2 — left — `.claude/tools/lib/spec-rules.mjs` not edited here (shares a directory with this plan's files)
- S29-D3 — left — `.claude/tools/lib/plan-trace.mjs` not edited here (shares a directory with this plan's files)
- S29-D4 — left — `.claude/tools/lib/plan-trace.mjs` not edited here (shares a directory with this plan's files)
- S29-D5 — left — S33 part P4 (S46) disposes of it
- S29-D6 — left — `.claude/tools/tests/rules-compat.test.mjs` not edited here (shares a directory with this plan's files)
- S29-D8 — left — `.claude/tools/tests/planner-checks-text.test.mjs` not edited here (shares a directory with this plan's files)
- S29-D9 — left — `.claude/tools/tests/rules-text.test.mjs` not edited here (shares a directory with this plan's files)
- S43-D1 — left — `.claude/tools/lib/view-ledger.mjs` not edited here (shares a directory with this plan's files)
- S43-D2 — left — Task 8 adds one sentence to the **Fix waves.** paragraph; the verbless sentence is reworded by S33 part P3 (S45)
- S43-D3 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` not edited here (shares a directory with this plan's files)
- S43-D4 — left — `.claude/tools/lib/view-ledger.mjs`, `.claude/tools/tests/view-ledger.test.mjs` not edited here (shares a directory with this plan's files)
- S20-D3 — taken — Task 5
- S20-D4 — taken — Task 5
- S20-D5 — taken — Task 6
- S20-D6 — taken — Task 6
- S20-D7 — taken — Task 7
- S20-D8 — taken — Task 4
- S20-D9 — left — S33 part P3 (S45) takes it
- S31-D1 — left — Task 2 changes only how `readReview` reads the full check; verdict reading is not changed
- S31-D2 — left — Task 2 changes only how `readReview` reads the full check; none-line reading is not changed
- S31-D3 — left — Task 2 changes only how `readReview` reads the full check; pinned reading is not changed
- S31-D4 — left — Task 2 changes only how `readReview` reads the full check; the Findings block and `read` are not changed
- S31-D5 — left — `.claude/tools/tests/view-tree-unit.test.mjs` not edited here (shares a directory with this plan's files)
- S31-D7 — left — Task 3 moves only settled carried minors out of the override; an unsettled minor on the old fixture still overrides, as the existing test pins
- S31-D8 — left — `historyOf` is not edited here (Task 6 changes only how app.js draws History)
- S31-D9 — left — `fixLines` is not edited here
- S31-D10 — left — Task 3 adds inputs to the step and task records; the numstat memo is not changed
- S31-D11 — left — `.claude/tools/lib/unit-changed.mjs` not edited here (shares a directory with this plan's files)
- S31-D12 — left — `taskRanges` is not edited here
- S31-D13 — left — `.claude/tools/tests/backlog-view-static-unit.test.mjs` not edited here (shares a directory with this plan's files)
- S31-D14 — left — `.claude/tools/lib/view-deferred.mjs` not edited here (shares a directory with this plan's files)
- S31-D15 — left — the record and group panes in routes.mjs are not edited; Task 3 tests only the unit record's new inputs
- S31-D18 — taken — Task 8
- S31-D19 — taken — Task 2
- S31-D20 — taken — Task 3
- S31-D22 — left — `.claude/tools/backlog-view/git.mjs` not edited here (shares a directory with this plan's files)
- S31-D23 — taken — Task 10
- S25-D1 — left — S33 part P4 (S46) disposes of it
- S25-D2 — left — `.claude/tools/lib/deferred-records.mjs` not edited here (shares a directory with this plan's files)
- S25-D3 — left — `.claude/tools/lib/deferred-records.mjs` not edited here (shares a directory with this plan's files)
- S25-D4 — left — `.claude/tools/lib/deferred-rules.mjs` not edited here (shares a directory with this plan's files)
- S25-D5 — left — `.claude/tools/lib/deferred-rules.mjs` not edited here (shares a directory with this plan's files)
- S25-D6 — left — `.claude/tools/lib/deferred-match.mjs` not edited here (shares a directory with this plan's files)
- S25-D7 — left — `.claude/tools/lib/plan-deferred.mjs` not edited here (shares a directory with this plan's files)
- S25-D8 — left — `.claude/tools/lib/plan-deferred.mjs` not edited here (shares a directory with this plan's files)
- S25-D9 — left — `.claude/tools/lib/plan-deferred.mjs`, `.claude/tools/tests/plan-deferred.test.mjs` not edited here (shares a directory with this plan's files)
- S25-D10 — left — S33 part P3 (S45) takes it
- S25-D11 — left — S33 part P3 (S45) takes it
- S25-D12 — left — S33 part P3 (S45) takes it
- S25-D13 — left — `.claude/tools/tests/step-deferred-text.test.mjs` not edited here (shares a directory with this plan's files)
- S25-D14 — left — S33 part P3 (S45) takes it
- S25-D17 — left — `.claude/tools/tests/step-deferred-text.test.mjs` not edited here (shares a directory with this plan's files)
- S25-D18 — left — `.claude/tools/tests/deferred-backfill.test.mjs`, `.claude/tools/tests/deferred-backfill-cli.test.mjs` not edited here (shares a directory with this plan's files)
- S25-D21 — left — `.claude/tools/lib/deferred-backfill.mjs` not edited here (shares a directory with this plan's files)
- S25-D23 — left — `.claude/tools/lib/deferred-backfill.mjs` not edited here (shares a directory with this plan's files)
- S25-D24 — left — S33 part P4 (S46) disposes of it
- S27-D1 — left — `.claude/tools/lib/cargo-gate.mjs` not edited here (shares a directory with this plan's files)
- S27-D3 — left — `.claude/tools/tests/cargo-run-gate.test.mjs` not edited here (shares a directory with this plan's files)
- S27-D4 — left — `.claude/tools/tests/read-log.test.mjs` not edited here (shares a directory with this plan's files)
- S27-D6 — left — `.claude/tools/lib/orchestrator-measures.mjs` not edited here (shares a directory with this plan's files)
- S27-D7 — left — `.claude/tools/tests/step-measures-cli.test.mjs` not edited here (shares a directory with this plan's files)

### Context

**Spec §3 (constraints), verbatim:**

~~~markdown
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
~~~

**Spec §7.2, verbatim (Task 1 swaps items 4 and 5: "4. **Changed**: …", "5. **Safe?** …", the text of each kept):**

~~~markdown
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
4. **Safe?** one line: hard checks (pass / fail / not run), open findings by
   severity, economy or saboteur scope touched, unplanned pinned values.
5. **Changed**: files and lines, rolled up from children; for a task, its
   commit(s); each line opens the commit's file list.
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
~~~

**Spec §7.4, verbatim:**

~~~markdown
### 7.4 Testing

Tree-builder tests on fixtures: a step with rules, a child scoped by Covers,
a retired rule, a step without rules (the S17 agreement test passes). Unit
pane data (ladder, roll-up, safe?, changed, history merge order) from pure
functions with unit tests, on an old ledger and a new one. The git call is
tested on a fixture repository. The page keeps S17's no-writes test.
~~~

**Spec §5.11 (owner), verbatim:**

~~~markdown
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
~~~

**Spec §10.1, the acceptance paragraph, verbatim:**

~~~markdown
Acceptance for 5.5 and 7.2 (the trial's re-run, inside the build): the child
step that builds them re-runs the S18 trial on S19 with the writer rules, the
same ten-question form and an assembled pane. It passes at 7 of 10 answered,
no misleading `open`/`safe` line, and no loss in the M5 brief comparison,
judged by a reviewer who did not build the briefs. Failing, 5.5 stays
reviewer-gated and the pane's summary row is hidden until fixed. [trial]
~~~

**Re-run results (`docs/studies/2026-11-24-recursive-decomposition/retrial-s19/results.md`), the parts Tasks 2, 3, 9 and 10 rely on (the pane-side causes and the counting rules; its per-question marks and the facts it lists as lost are left out on purpose, see Task 8; Task 9's judge reads the file itself):**

~~~markdown
## Result: FAIL

| Mark | Result | Bar | Outcome |
|---|---|---|---|
| M1 coverage | 6.5 of 10 | 7 | fail |
| M2 misleading open:/safe: lines | misleading lines present | none | fail |
| M5 sibling summaries in briefs | no loss on Task 4 or Task 5 | no loss | pass |

Consequence (§10.1): `SUMMARY_ROW = false` in `.claude/tools/lib/unit-pane.mjs`. The pane shows "summary row hidden: acceptance re-run failed" and links this file.

Total 6.5 of 10, below the bar of 7.

Main cause: the pane shows only the last `## Summary` of a task. For S19 T2..T5 that is the after-fix block, and its did: line opens "as in S19/T<n>", which refers to a block the pane no longer shows.

## M2: the misleading lines

The ten reviewed blocks' open:/safe: lines were checked against the S19 reviews, the branch review, the fix wave and progress.md: none misleads. The pane lines are what fail:

1. **Counted.** The S19 and S19/T5 panes carry "minor (carried): re-review input list at SKILL.md:149-150 should say 'plus item 2's inputs'". By the override rule it presents the minor as still open after the merge. The ledger contradicts it: fix-wave-1-report change 4 added the inputs (d60f571), and progress.md's branch review line lists "re-review inputs" as fixed. Source: progress.md's Task 5 line read without the later fix line, plus the item's stale S19-D1.
2. **Counted (a safe? row error).** Every unit's safe row reads "hard: not run". Every S19 task review, the branch review and the fix-wave review ran the full check (tests exit 0, 413 pass; backlog-check and preflight exit 0). The reviews use no `full check: EXIT=` line, so "not recorded" would be the honest reading of an unparsed shape.
3. Noted, not counted: S19, T1, T2 and T3 show "pinned: not recorded" while T4 and T5 show "pinned: none"; all reviews state pinned_values_unplanned none. This is absence wording, not a false claim.
4. Noted, not counted: for S19, T1, T2, T4 and T5 the pane prints "~ open: ... / ~ safe: ... (overridden by the findings below)", but the only following lines are "findings not read". The mark points at nothing.

## Notes for what follows (the judge's)

- **The pane shows only the last `## Summary` of a task.** After-fix blocks open with "as in S19/T<n>", so the pane drops each task's own facts. This caused most of the M1 losses.
- **Every safe row reads "hard: not run"** for a review shape the parser does not read, though each S19 review ran the full check. This is the other pane-side cause (M2 item 2).
- **The answerer ran as the reviewer agent type**, whose prompt carries S19's own "Working in scripts" text. No contamination is seen, but a neutral agent type would close the channel in the next re-run.
~~~

The 2026-11-26 run's procedure (S31 plan `docs/superpowers/plans/2026-11-26-unit-pane-and-deferred-view.md` Task 11, Steps 2, 5 and 6, verbatim):

~~~markdown
- [ ] **Step 2: Pane dump from a clone.** `git clone --quiet /home/lestairon/projects/agent-world <scratchpad>/s19-clone` (main's tip). In the clone only, append each reviewed task block as a `## Summary` at the end of its `task-<n>-review.md` copy (for a task the fix wave touched, its fix block after its own, so the fix block is last), and the step block as `## Summary` in the `progress.md` copy. From this worktree run `node .claude/tools/backlog-view/server.mjs --root <clone> --pane S19` and `--pane S19/T<n>` for n 1 to 5, and write the outputs, each under a `## <id>` heading, to `pane-S19.txt`. Nothing under the real S19 ledger or item changes. S19's branch review has no `## Findings` block, so its pane is expected to show `findings not read` (revision 1); that is the recorded result, not a defect to fix here.
- [ ] **Step 5 (orchestrator): The answerer.** Spawn a fresh agent (the reviewer agent type) given only `questions.md` and `pane-S19.txt`, told to answer each question from the pane alone and to write "not in the pane" rather than guess; it writes `.superpowers/sdd/2026-11-26-unit-pane-and-deferred-view/retrial-answers.md`.
- [ ] **Step 6 (orchestrator, then reviewer): The judge.** Task 11's review is the judge, a reviewer who checked no summary in Task 10 and built none of the briefs. It scores each answer against `answers-full.md` (M1); lists every `open:`/`safe:` line in the reviewed blocks and `pane-S19.txt` that misleads against the ledger and reviews (M2); compares each task's two M5 briefs against that task's diff and plan text by the trial's rubric, reading `m5-key.md` only after scoring. It writes the marks and a pass or fail against §10.1 in `task-11-review.md`. Its verdict is about the procedure, not the marks: approved when questions and references were committed before any summary, the clone (not S19's ledger) was used, the reviewed blocks were the ones dumped and briefed, and the answerer had only its two files; `changes_requested` otherwise.
~~~

Re-run inputs on `main` (all committed), for Task 9 only (Task 8's writer and reviewer read none of `questions.md`, `answers-full.md`, `pane-S19.txt`, `results.md`, `m5-briefs.md` or the M5 key): `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/questions.md`, `answers-full.md`, `summaries.md` (headings `### S19/T1`, `### S19/T2`, `### S19/T2 after fix wave 1` … `### S19/T5 after fix wave 1`, `### S19`, then `## Reviewed` with the same labels), `m5-briefs.md`, `pane-S19.txt`, `results.md`. The M5 key is in S31's ledger, `.superpowers/sdd/2026-11-26-unit-pane-and-deferred-view/m5-key.md`; the judge reads it only after scoring. Fix wave 1 touched T2, T3, T4, T5 (`summaries.md`, "Which tasks fix wave 1 touched"). One reviewed after-fix block, verbatim from `summaries.md` `## Reviewed`, as the shape S31-D18 names (not a Task 8 source):

~~~text
### S19/T5 after fix wave 1
did: as in S19/T5, and a fresh fix-round or re-review spawn now also gets item 2's inputs: task number, commit range, implementer's report and digest
found: the re-review input list at SKILL.md item 3 gained the clause; frontmatter unchanged; full check 413 pass 0 fail
differs: none
open: fix-wave-1 review minor, deferred (progress.md "Deferred minors", item S19-D2): the rewrap leaves a short orphan line ("resume. A") in SKILL.md item 3
safe: text only, no frontmatter or tests; no economy or saboteur scope; pinned values: none
~~~

The ten questions are in `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/questions.md`, and the 2026-11-26 pane dump in `pane-S19.txt` beside it; Task 9 hands the questions to the answerer and the judge reads the dump, by path. Neither is quoted here, and Task 8 reads neither.

**`lib/unit-pane.mjs` today: the rows.**

~~~js
function carriedFor(carried, kind, n) {
  const list = (Array.isArray(carried) ? carried : []).filter((c) => isObj(c) && typeof c.text === 'string')
  const mine = kind === 'task' ? list.filter((c) => Number.isInteger(n) && c.task === n) : list
  return mine.map((c) => ({
    kind: 'carried', severity: 'minor', text: c.text, check: null, file: null,
    task: Number.isInteger(c.task) ? c.task : null, line: Number.isInteger(c.line) ? c.line : null,
  }))
}


// …
function summaryRow(r, show) {
  const s = summaryOf(r.summary, { show })
  if (s.hidden) {
    return { row: 'summary', label: 'summary', lines: [lineOf('summary row hidden: acceptance re-run failed', { link: linkTo('main', HIDDEN_RESULTS) })] }
  }
  const lines = []
  for (const f of s.five) {
    let text = f.key + ': ' + f.text
    if (f.reviewed === false) text += ' (not reviewed)'
    if (f.overridden) text += ' (overridden by the findings below)'
    lines.push(lineOf(text, { muted: f.overridden === true }))
  }
  for (const c of s.children) lines.push(lineOf('child ' + c.id + ': ' + c.did))
  for (const d of s.decisions) lines.push(lineOf('decision ' + d.date + ': ' + d.text, { link: linkTo(r.root, str(r.itemPath)) }))
  for (const f of s.findings) {
    const head = f.kind === 'unread' ? '' : f.kind === 'carried' ? 'minor (carried): ' : (f.severity ?? 'unrated') + ': '
    lines.push(lineOf(head + f.text, { link: linkTo(r.root, inDir(r.ledgerDir, f.file)) }))
  }
  for (const q of s.questions) lines.push(lineOf('question: ' + q.text + (q.sections.length > 0 ? ' (' + q.sections.join(', ') + ')' : '')))
  return { row: 'summary', label: 'summary', lines: orNot(lines) }
}

function ladderRow(r) {
  const l = isObj(r.ladder) ? r.ladder : null
  const lines = []
  if (l !== null) {
    const rungs = Array.isArray(l.rungs) ? l.rungs : []
    if (rungs.length === 0 && typeof l.current === 'string') lines.push(lineOf('▶ ' + l.current))
    for (const rung of rungs) {
      const mark = rung === l.current ? '▶ ' : '  '
      const count = isObj(l.counts) && Number.isInteger(l.counts[rung]) && Number.isInteger(l.live) ? ' ' + l.counts[rung] + ' of ' + l.live : ''
      lines.push(lineOf(mark + rung + count))
    }
    if (rungs.length > 0 && l.current === null) lines.push(lineOf('current rung: not recorded'))
    if (Number.isInteger(l.notRecorded) && l.notRecorded > 0) lines.push(lineOf(l.notRecorded + ' of ' + l.live + ' not recorded'))
    if (typeof l.own === 'string') lines.push(lineOf('own: ' + l.own))
  }
  return { row: 'ladder', label: 'ladder', lines: orNot(lines) }
}

function safeRow(r) {
  const s = isObj(r.safe) ? r.safe : safeOf(null)
  const f = s.findings
  let findings = NOT_RECORDED
  if (isObj(f)) {
    findings = f.critical + ' critical, ' + f.important + ' important, ' + f.minor + ' minor'
    if (Number.isInteger(f.unrated) && f.unrated > 0) findings += ', ' + f.unrated + ' unrated'
    if (s.unread === true) findings += ' (not all read)'
  }
  const world = Number.isInteger(s.worldFiles) ? (s.worldFiles === 0 ? 'none' : s.worldFiles + ' files') : NOT_RECORDED
  const text = 'hard: ' + s.hard + ' · findings: ' + findings + ' · world code: ' + world + ' · pinned: ' + (str(s.pinned) ?? NOT_RECORDED)
  return { row: 'safe', label: 'safe', lines: [lineOf(text)] }
}

function changedRow(r) {
  const c = isObj(r.changed) ? r.changed : null
  if (c === null || !Array.isArray(c.files)) return { row: 'changed', label: 'changed', lines: [lineOf(NOT_RECORDED)] }
  const binary = c.files.filter((f) => isObj(f) && !(Number.isInteger(f.added) && Number.isInteger(f.deleted))).length
  const lines = [lineOf(c.files.length + ' files, +' + c.added + ' −' + c.deleted + (binary > 0 ? ' (' + binary + ' binary)' : ''))]
  if (r.kind === 'task') {
    for (const k of Array.isArray(c.commits) ? c.commits : []) {
      if (!isObj(k)) continue
      lines.push(lineOf(String(k.sha ?? '').slice(0, 7) + ' ' + String(k.subject ?? ''), { files: (Array.isArray(k.files) ? k.files : []).map(fileText) }))
    }
  } else {
    for (const f of c.files) lines.push(lineOf(fileText(f)))
  }
  return { row: 'changed', label: 'changed', lines }
}

function historyRow(r) {
  const lines = (Array.isArray(r.history) ? r.history : []).filter(isObj).map((h) => lineOf(
    (typeof h.date === 'string' ? h.date : 'undated') + (typeof h.time === 'string' ? ' ' + h.time : '') + ' ' + String(h.text ?? ''),
    { link: linkTo(r.root, isObj(h.source) ? str(h.source.path) : null) },
  ))
  return { row: 'history', label: 'history', lines: orNot(lines) }
}


// …
export function paneRows(record, opts) {
  const show = isObj(opts) && Object.hasOwn(opts, 'show') && opts.show !== undefined ? opts.show : SUMMARY_ROW
  const r = isObj(record) ? record : {}
  const rows = []
  const add = (fn, row) => {
    try {
      rows.push(fn())
    } catch {
      rows.push({ row, label: row, lines: [lineOf(NOT_RECORDED)] })
    }
  }
  add(() => nameRow(r), 'name')
  add(() => summaryRow(r, show), 'summary')
  add(() => ladderRow(r), 'ladder')
  add(() => safeRow(r), 'safe')
  add(() => changedRow(r), 'changed')
  add(() => historyRow(r), 'history')
  add(() => deferredRow(r), 'deferred')
  add(() => linksRow(r), 'links')
  return rows
}
~~~

`SUMMARY_ROW` and `HIDDEN_RESULTS`:

~~~js
export const SUMMARY_ROW = false
export const HIDDEN_RESULTS = 'docs/studies/2026-11-24-recursive-decomposition/retrial-s19/results.md'
~~~

`safeOf` (whole):

~~~js
const NOT_RUN = () => ({ hard: 'not run', findings: null, worldFiles: null, pinned: 'not recorded' })

export function safeOf(arg) {
  try {
    const { review = null, findings = null, changed = null } = isObj(arg) ? arg : {}
    const rev = isObj(review) ? review : null
    const out = NOT_RUN()
    if (isObj(changed) && Array.isArray(changed.files)) {
      out.worldFiles = changed.files.filter((f) => isObj(f) && typeof f.path === 'string' && f.path.startsWith('crates/')).length
    }
    if (rev === null) return out
    out.hard = rev.fullCheck === 'pass' || rev.fullCheck === 'fail' || rev.fullCheck === 'not run' ? rev.fullCheck : 'not run'
    out.pinned = rev.pinned === null || rev.pinned === undefined ? 'not recorded' : rev.pinned
    const list = Array.isArray(findings) ? findings : Array.isArray(rev.findings) ? rev.findings : []
    if (rev.read === false) {
      if (list.length === 0) return out
      out.findings = countFindings(list)
      out.unread = true
      return out
    }
    out.findings = countFindings(list)
    return out
  } catch {
    return NOT_RUN()
  }
}
~~~

**`lib/unit-record.mjs` today: the full-check reading.** Header comment: 'the last "full check:" line gives fullCheck: "EXIT=0" pass, another "EXIT=<n>" fail, anything else or no line "not run"'. Code:

~~~js
const FULL_CHECK = /^(?:[-*]\s+)?full check:\s*(.*)$/
const emptyReview = () => ({ verdict: null, fullCheck: 'not run', pinned: null, findings: [], read: false })
// in readReview, per line:
      const f = FULL_CHECK.exec(line)
      if (f) check = f[1].trim()
// after the loop:
    if (check !== null) {
      const e = /^EXIT=(\d+)\b/.exec(check)
      if (e) out.fullCheck = e[1] === '0' ? 'pass' : 'fail'
    }
~~~

Existing full-check pins: `tests/unit-record.test.mjs:73-75` (`readReview(null)` and the absent old `task-1-review.md` give `fullCheck: 'not run'`; `'verdict: approved\nfull check: not run'` gives `'not run'`), :81 :107 :123 `pass`, :93 `fail`; `tests/unit-pane.test.mjs:96` (`safeOf({ review: null, changed: null })` deep-equals `{ hard: 'not run', findings: null, worldFiles: null, pinned: 'not recorded' }`). Strict lines in the fixtures: `fixtures/unit/new/branch-review.md:4` `full check: EXIT=1 (1 test fails)`; `new/task-1-review.md:4` and :20 (`EXIT=1`, then `EXIT=0`); `real/s27-task-1-review.md:5` and :51 `full check: EXIT=0` (with loose `- Full check, run by the reviewer …` bullets at :8 and :54); `real/s27-task-2-review.md:5` `full check: EXIT=0` then a `## Full check (run by the reviewer)` heading at :7.

**The five S19 full-check shapes (S31-D19), verbatim. Task 2 copies each into a fixture:**

`.superpowers/sdd/2026-11-24-batching-and-cache-health/task-1-review.md:5`:

~~~text
- Full check run by reviewer: tests exit 0, backlog-check exit 0 (23 items, no contradictions), preflight exit 0.
~~~

`.superpowers/sdd/2026-11-24-batching-and-cache-health/task-2-review.md:6`:

~~~text
- Full check rerun: tests exit 0 (pass 413, fail 0); backlog-check exit 0 (23 items); preflight exit 0.
~~~

`.superpowers/sdd/2026-11-24-batching-and-cache-health/task-5-review.md:12-15`:

~~~text
### Full check (run by reviewer, from WT)
- `node --test '.claude/tools/tests/*.test.mjs'`: exit 0, tests 413, pass 413, fail 0.
- `backlog-check.mjs --check --root WT`: exit 0, "backlog: 23 items, no contradictions".
- `preflight.mjs --root WT`: exit 0, "preflight: configuration matches the repo".
~~~

`.superpowers/sdd/2026-11-24-batching-and-cache-health/branch-review.md:7-10`:

~~~text
## Full check (run by this reviewer, from the worktree)
- `node --test '.claude/tools/tests/*.test.mjs'`: exit 0, tests 413, pass 413, fail 0
- `node .claude/tools/backlog-check.mjs --check --root <WT>`: exit 0, "backlog: 23 items, no contradictions"
- `node .claude/tools/preflight.mjs --root <WT>`: exit 0, "preflight: configuration matches the repo"
~~~

`.superpowers/sdd/2026-11-24-batching-and-cache-health/fix-wave-1-review.md:8`:

~~~text
- Full check from WT: node --test exit 0; backlog-check exit 0 ("backlog: 23 items, no contradictions"); preflight exit 0.
~~~

The fix-wave review also has a shell-verification bullet that is **not** a full-check mention: `- Shell: cmd='echo first && false && echo last' -> exitCode 1, file "first\nEXIT=1". …`

**Carried minors and the record they became.** `carriedMinors(progressText)` returns `{ text, task, line }` in file order (line 1-based). Old shapes: the text after `Deferred minors:` (task null) and the minor text of `Task <n>: complete (…; <k> minor(s) deferred: <text>)` (task n). New shape: `- ` lines of a `## Carried minors (deferred)` block, a `task-<n>: ` prefix giving task n. S19's `progress.md` (the Task 5 line is line 35):

~~~text
Task 1: complete (commits c15d63c..b67ebdb, review clean)
Task 2: complete (commits b67ebdb..5655bb2, review clean)
Task 3: complete (commits 5655bb2..89c2adb, review clean; controller checked graph tool names against reviewer.md frontmatter: all present)
Task 4: complete (commits 89c2adb..6df6878, review clean; controller confirmed the test counts: pass 413, fail 0)
Task 5: complete (commits 6df6878..0282fff, review clean; 1 minor deferred: re-review input list at SKILL.md:149-150 should say "plus item 2's inputs")
Branch review: changes_requested (branch-review.md): EXIT= example gave a false pass for chained commands (3 agents); reviewer write-scope contradiction. Fix wave 1 (0282fff..d60f571) fixed both plus minors (conditional unawaited start, re-review inputs); verified in shell (first&&false&&last -> exit 1, EXIT=1). Scoped re-review clean.
Deferred minors: orphan wrap line in SKILL.md; reviewer.md "big output" bullet relies on its scope sentence for the no-scratchpad fallback; cbm-code-discovery-gate may refuse tools.Grep/Glob (already covered by "check every inner result").
~~~

S19's item record of that minor (`.claude/backlog/items/S19-batching-and-cache-health.md`):

~~~text
- S19-D1 — Task 5: complete (commits 6df6878..0282fff, review clean; 1 minor deferred: re-review input list at SKILL.md:149-150 should say "plus item 2's inputs")
  - from: back-fill — `.superpowers/sdd/2026-11-24-batching-and-cache-health/progress.md`:35
  - touches: unknown
  - state: 2026-11-25 — open
~~~

`lib/deferred-records.mjs` `parseDeferred` gives each record `{ id, item, n, what, line, from: { path, line, backfill }, touches, rule, state, leftBy }`; `state` is parsed from `STATE = /^(\d{4}-\d{2}-\d{2}) — (?:(open)|taken by ([A-Za-z][A-Za-z0-9]*)|dismissed \((.+)\))$/`. In `routes.mjs` the pane's `stateText` reads `s.kind` (`'open' | 'taken' | 'dismissed'`), `s.by` and `s.reason`, and the item's records come from:

~~~js
// An item's own records (every state), for its unit pane's deferred row.
const itemRecords = (snap, info) =>
  info?.item ? (snap.records ?? []).filter((r) => r.root === info.root && r.file === info.item.file) : []
~~~

A task node's `info` has `stepId`; its step item's records are `itemRecords(snap, snap.nodes.get(info.stepId))`.

`lib/unit-changed.mjs` `attributeCommits({ commits, tasks, fixes })` → `{ byTask: Map<n, commits[]>, stepOnly, fixOf: Map<sha, wave> }`; a fix commit goes under every task whose own commits touch one of its paths. `routes.mjs` `stepRecord` and `taskRecord` today (the summary inputs Task 3 extends):

~~~js
function stepRecord(snap, ctx) {
  const { meta, sections, ledger } = ctx
  const progressPath = ledgerPath(ctx, 'progress.md')
  const kids = ctx.tasks.length > 0
    ? ctx.tasks.map((t) => ({ kind: 'task', ...taskTaskRung(ctx, t.n) }))
    : childSteps(snap, ctx.id).map(treeStepRung)
  const own = ctx.tasks.length > 0
    ? stepRung({ status: meta.status, tasks: rollUp(kids, TASK_RUNGS) }).rung
    : stepRung({ status: meta.status }).rung
  const review = reviewOf(ctx, 'branch-review.md')
  const changed = ctx.log === null ? null : changedOf(ctx.log)
  const fixes = fixLines({ fixes: fixRanges(ctx.progress), files: ctx.files, commits: ctx.log ?? undefined })
  const history = historyOf({
    ledgerHistory: ledger?.history ?? [], attempts: ledger?.attempts ?? [],
    decisions: sections.decisions, evidence: sections.evidence,
    commits: ctx.log ?? [], planPath: meta.plan, fixes,
    itemPath: ctx.info.item.file, ledgerPath: progressPath,
  })
  return {
    title: meta.title ?? ctx.id,
    why: whyOf({ kind: 'step', planText: ctx.planText }),
    itemPath: ctx.info.item.file,
    ledgerDir: ctx.ledgerDir,
    summary: {
      kind: 'step', summary: ledger?.summary ?? null, childSummaries: childSummaries(snap, ctx.id),
      decisions: sections.decisions, findings: [{ file: 'branch-review.md', review }],
      carried: carriedMinors(ctx.progress), questions: sections.questions,
    },
    ladder: ladderOf({ kind: 'step', rung: own, children: kids }),
    safe: safeOf({ review, changed }),
    changed,
    history: fixPaths(ctx, history),
    links: [
      servable(snap, ctx.rootKey, meta.plan) ? meta.plan : null,
      ctx.names.includes('progress.md') ? progressPath : null,
      ctx.names.includes('branch-review.md') ? ledgerPath(ctx, 'branch-review.md') : null,
      servable(snap, ctx.rootKey, meta.spec) ? meta.spec : null,
    ].filter((p) => p !== null),
  }
}

function taskRecord(snap, ctx, info) {
  const n = info.n
  const { sections, ledger } = ctx
  const task = ctx.tasks.find((t) => t.n === n)
  const section = task && ctx.planText !== null ? ctx.planText.split(/\r?\n/).slice(task.line - 1, task.end - 1).join('\n') : null
  const reviewName = `task-${n}-review.md`
  const review = reviewOf(ctx, reviewName)
  const fixList = fixRanges(ctx.progress)
  const attributed = ctx.log === null ? null : attributeCommits({ commits: ctx.log, tasks: taskRanges(ctx.progress), fixes: fixList })
  const own = attributed?.byTask.get(n)
  const changed = Array.isArray(own) ? changedOf(own) : null
  const waves = new Set((own ?? []).map((c) => attributed.fixOf.get(c.sha)).filter((w) => w !== undefined))
  const fixes = fixLines({ fixes: fixList.filter((f) => waves.has(f.n)), files: ctx.files, commits: ctx.log ?? undefined })
  const named = T_NAMED(n)
  const progressPath = ledgerPath(ctx, 'progress.md')
  const history = historyOf({
    ledgerHistory: (ledger?.history ?? []).filter((h) => named.test(h.text ?? '')),
    attempts: (ledger?.attempts ?? []).filter((a) => a.task === n),
    decisions: decisionsFor(sections.decisions, { kind: 'task', n }), evidence: [],
    fixes, itemPath: ctx.info.item.file, ledgerPath: progressPath,
  })
  const plan = ctx.meta.plan
  return {
    title: info.title,
    why: whyOf({ kind: 'task', taskSection: section }),
    itemPath: ctx.info.item.file,
    ledgerDir: ctx.ledgerDir,
    summary: {
      kind: 'task', n, summary: taskSummary(n, ctx.files), decisions: sections.decisions,
      findings: [{ file: reviewName, review }], carried: carriedMinors(ctx.progress), questions: sections.questions,
    },
    ladder: ladderOf({ kind: 'task', rung: taskTaskRung(ctx, n).rung }),
    safe: safeOf({ review, changed }),
    changed,
    history: fixPaths(ctx, history),
    links: [
      ...['brief', 'report', 'review'].map((k) => `task-${n}-${k}.md`).filter((f) => ctx.names.includes(f)).map((f) => ledgerPath(ctx, f)),
      servable(snap, ctx.rootKey, plan) ? plan : null,
    ].filter((p) => p !== null),
  }
}

function taskRecord(snap, ctx, info) {
  const n = info.n
  const { sections, ledger } = ctx
  const task = ctx.tasks.find((t) => t.n === n)
  const section = task && ctx.planText !== null ? ctx.planText.split(/\r?\n/).slice(task.line - 1, task.end - 1).join('\n') : null
  const reviewName = `task-${n}-review.md`
  const review = reviewOf(ctx, reviewName)
  const fixList = fixRanges(ctx.progress)
  const attributed = ctx.log === null ? null : attributeCommits({ commits: ctx.log, tasks: taskRanges(ctx.progress), fixes: fixList })
  const own = attributed?.byTask.get(n)
  const changed = Array.isArray(own) ? changedOf(own) : null
  const waves = new Set((own ?? []).map((c) => attributed.fixOf.get(c.sha)).filter((w) => w !== undefined))
  const fixes = fixLines({ fixes: fixList.filter((f) => waves.has(f.n)), files: ctx.files, commits: ctx.log ?? undefined })
  const named = T_NAMED(n)
  const progressPath = ledgerPath(ctx, 'progress.md')
  const history = historyOf({
    ledgerHistory: (ledger?.history ?? []).filter((h) => named.test(h.text ?? '')),
    attempts: (ledger?.attempts ?? []).filter((a) => a.task === n),
    decisions: decisionsFor(sections.decisions, { kind: 'task', n }), evidence: [],
    fixes, itemPath: ctx.info.item.file, ledgerPath: progressPath,
  })
  const plan = ctx.meta.plan
  return {
    title: info.title,
    why: whyOf({ kind: 'task', taskSection: section }),
    itemPath: ctx.info.item.file,
    ledgerDir: ctx.ledgerDir,
    summary: {
      kind: 'task', n, summary: taskSummary(n, ctx.files), decisions: sections.decisions,
      findings: [{ file: reviewName, review }], carried: carriedMinors(ctx.progress), questions: sections.questions,
    },
    ladder: ladderOf({ kind: 'task', rung: taskTaskRung(ctx, n).rung }),
    safe: safeOf({ review, changed }),
    changed,
    history: fixPaths(ctx, history),
    links: [
      ...['brief', 'report', 'review'].map((k) => `task-${n}-${k}.md`).filter((f) => ctx.names.includes(f)).map((f) => ledgerPath(ctx, f)),
      servable(snap, ctx.rootKey, plan) ? plan : null,
    ].filter((p) => p !== null),
  }
}
~~~

**`server.mjs` `--pane`** (Task 4 adds `--show-summary`): usage `node .claude/tools/backlog-view/server.mjs [--port N] [--root <repo>] [--dump] [--pane <id>]`; `parseArgs` builds `{ port: 8790, root, dump: false, pane: null }`; the pane path is `const unit = unitOf(snap, schema, opts.pane, found.info)` then `process.stdout.write(paneText(unit.rows))`. `unitOf(snap, schema, id, info, memo = new Map(), opts = {})` passes `opts` to `paneRows`, whose `show` defaults to `SUMMARY_ROW`.

**`app.js` today: the unit pane, selection and file opening.**

~~~js
async function select(id) {
  if (id !== selectedId) shownFile = null
  selectedId = id
  const seq = ++requestSeq
  markSelected()
  try {
    const res = await fetch('/api/node?id=' + encodeURIComponent(id))
    const data = await res.json()
    if (seq !== requestSeq) return
    if (!res.ok) throw new Error(data.error || 'http ' + res.status)
    shownFile = null
    renderPane(data)
  } catch (e) {
    if (seq !== requestSeq) return
    paneEl.replaceChildren(el('p', 'note', String(e.message || e)))
  }
}


// One section per row of the unit pane (pane.unit.rows): the label as a small
// heading, each line as text. Every string goes through textContent (el()).
function unitLineEl(l) {
  const files = Array.isArray(l.files) ? l.files : []
  const cls = 'unit-line' + (l.muted ? ' muted' : '')
  if (files.length > 0) {
    const details = el('details', cls)
    details.appendChild(el('summary', null, l.text))
    const ul = el('ul', 'unit-files')
    for (const f of files) ul.appendChild(el('li', null, f))
    details.appendChild(ul)
    return details
  }
  if (l.link && typeof l.link.path === 'string') {
    const btn = el('button', cls, l.text)
    btn.addEventListener('click', () => openFile(l.link.root, l.link.path, ''))
    return btn
  }
  return el('div', cls, l.text)
}

function renderUnit(unit) {
  const box = el('div', 'unit')
  for (const row of unit.rows || []) {
    const sec = el('section', 'unit-row unit-' + row.row)
    sec.appendChild(el('h4', 'unit-label', row.label))
    for (const l of row.lines || []) sec.appendChild(unitLineEl(l))
    box.appendChild(sec)
  }
  return box
}


// …
function renderPane(pane) {
  paneEl.replaceChildren()
  currentFile = pane.file
  currentRoot = pane.root
  if (pane.unit && Array.isArray(pane.unit.rows)) paneEl.appendChild(renderUnit(pane.unit))
  if (pane.rules) {
    if (pane.id !== rulesTabNode) {
      rulesTabNode = pane.id
      rulesTabShown = 'Rules'
    }
    paneEl.appendChild(renderRules(pane.rules))
  }
  const table = el('table')
  for (const pair of pane.header || []) {
    const tr = el('tr')
    tr.append(el('th', null, pair[0]), el('td', null, pair[1]))
    table.appendChild(tr)
  }
  paneEl.appendChild(table)
  if ((pane.errors || []).length) {
    const ul = el('ul', 'errors')
    for (const e of pane.errors) ul.appendChild(el('li', null, e))
    paneEl.appendChild(ul)
  }
  for (const b of pane.badges || []) paneEl.appendChild(badgeEl(b))
  const body = el('div', 'body')
  setRendered(body, pane.bodyHtml || '')
  wireLinks(body)
  paneEl.appendChild(body)
  const links = el('div', 'links')
  for (const l of pane.links || []) {
    const btn = el('button', null, l.label + ': ' + l.path)
    if (l.servable === false) {
      btn.disabled = true
      links.append(btn, el('span', 'note', 'not servable'))
    } else {
      btn.addEventListener('click', () => openFile(l.root, l.path, ''))
      links.appendChild(btn)
    }
  }
  paneEl.appendChild(links)
}


// …
async function openFile(root, path, from) {
  const seq = ++requestSeq
  const view = el('div', 'file')
  view.appendChild(el('h3', null, path))
  try {
    const res = await fetch('/api/file?root=' + encodeURIComponent(root) + '&path=' + encodeURIComponent(path) +
      '&from=' + encodeURIComponent(from))
    const data = await res.json()
    if (seq !== requestSeq) return
    if (!res.ok) {
      view.appendChild(el('p', 'note', data.error || 'error ' + res.status))
    } else {
      currentFile = path
      currentRoot = root
      shownFile = { root, path, from }
      const body = el('div', 'body')
      setRendered(body, data.html || '')
      wireLinks(body)
      view.appendChild(body)
    }
  } catch (e) {
    if (seq !== requestSeq) return
    view.appendChild(el('p', 'note', 'server unreachable'))
  }
  if (seq !== requestSeq) return
  paneEl.replaceChildren(view)
}
~~~

**`style.css` today (whole):**

~~~css
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #14161a; color: #d6d9de;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; }
body { display: flex; flex-direction: column; }
#status { padding: 4px 10px; background: #0e1013; color: #8a8f98; font-size: 11px; border-bottom: 1px solid #262a31; }
#layout { display: flex; flex: 1; min-height: 0; }
#tree { width: 42%; min-width: 280px; overflow: auto; padding: 6px; border-right: 1px solid #262a31; }
#pane { flex: 1; overflow: auto; padding: 12px 16px; }
.row { display: flex; align-items: baseline; gap: 6px; padding: 1px 4px; cursor: pointer; white-space: nowrap; }
.row:hover { background: #1d2127; }
.row.selected { background: #26324a; }
.toggle { width: 1em; display: inline-block; color: #8a8f98; }
.rid { color: #9fb4d4; }
.badge { padding: 0 5px; border-radius: 3px; font-size: 11px; color: #14161a; }
.badge.error { background: #e5534b; }
.badge.warning { background: #e0a82e; }
.badge.flight { background: #4c9be8; }
.cost { color: #8a8f98; font-size: 11px; }
.children { margin-left: 16px; }
.hidden { display: none; }
table { border-collapse: collapse; margin: 8px 0; }
th, td { border: 1px solid #2f343c; padding: 3px 8px; text-align: left; vertical-align: top; }
pre { background: #0e1013; padding: 8px; overflow: auto; }
code { color: #c9d1a8; }
a { color: #6cb0ff; }
blockquote { margin: 8px 0; padding-left: 10px; border-left: 3px solid #3a414b; color: #aab0b9; }
button { background: #232830; color: #d6d9de; border: 1px solid #3a414b; padding: 3px 8px; margin: 2px 4px 2px 0; font: inherit; cursor: pointer; }
button:disabled { opacity: 0.5; cursor: not-allowed; }
.errors li, .note { color: #e5534b; }
.row.proposed { border: 1px dashed #3a414b; color: #8a8f98; }
.row.proposed .rid { color: #8a8f98; }
.row.dropped .title { text-decoration: line-through; }
.badge.split { background: #a371f7; }
.badge.depends { background: #8b949e; }
.badge.estimate { background: #3a414b; color: #d6d9de; }
.badge.changed { background: #e0a82e; }
.badge.dropped { background: #6e7681; }
.unit-row { margin: 0 0 10px; padding-bottom: 6px; border-bottom: 1px solid #262a31; }
.unit-label { margin: 0 0 3px; font-size: 11px; font-weight: normal; text-transform: uppercase; color: #8a8f98; }
.unit-line { margin: 1px 0; white-space: pre-wrap; }
.muted { color: #8a8f98; }
button.unit-line { display: block; text-align: left; margin: 1px 0; }
details.unit-line summary { cursor: pointer; }
.unit-files { margin: 2px 0 2px 16px; padding: 0; list-style: none; color: #aab0b9; }
.rules-tabs { margin: 0 0 10px; }
.rules-tab { margin: 0 4px 0 0; }
.rules-tab.active { background: #26324a; border-color: #4c9be8; }
.flow-box { margin: 0 0 10px; padding: 4px 8px; border: 1px solid #2f343c; }
.flow-band { margin: 0 0 10px; padding: 4px 8px; border: 1px dashed #3a414b; }
.flow-pin { display: inline-block; margin: 0 6px 0 0; padding: 0 5px; border-radius: 3px; background: #232830; color: #9fb4d4; }
.rule-says { white-space: pre-wrap; }
.rule-source { margin: 0 0 0 6px; padding: 0 5px; font-size: 11px; color: #8a8f98; }
.untraced { color: #e0a82e; }
.row.retired .title { text-decoration: line-through; }
~~~

**`tests/backlog-view-static-unit.test.mjs` pins (must keep holding):** `pane\.unit`, `\.rows\b`, `function renderUnit\(`; exactly two `setRendered(` calls besides its definition and one `innerHTML`; no `setRendered` or `innerHTML` between `function unitLineEl` and `function renderPane`; `el('details'` and `el('summary'`; `openFile(l.link.root, l.link.path, '')`; `.unit-row`, `.unit-label`, `.muted` in the CSS. `tests/backlog-view-static.test.mjs`, `-split` and `-rules` read the same files; run them unedited.

**Pane pins Task 1 and Tasks 4 to 6 rely on** (`tests/unit-pane-rows.test.mjs`): the Changed lines of a task `['2 files, +7 −1 (1 binary)', 'bbbbbbb fix two', 'aaaaaaa task one']` and of a step `['1 files, +1 −1', 'crates/x.rs +1 −1']`; History lines as dated text; the hidden summary on a **step** (`newStep()`, `{ show: false }`) is the one line `summary row hidden: acceptance re-run failed` linked to `HIDDEN_RESULTS` (:166-172); the safe text of the old step `hard: not run · findings: not recorded · world code: not recorded · pinned: not recorded`; `paneText` prints a row with no lines as its label alone. `tests/backlog-view-unit.test.mjs:137-138` checks the S7 step's rows apart from `summary`, and `--pane S7` output starts `S7 · 10\n  step S7\n`.

**SKILL.md **Fix waves.** paragraph today (Task 8 adds one sentence after "(that summary replaces the task's in every reader)"):**

~~~markdown
**Fix waves.** A fix round or a branch fix wave (section 5 routes branch findings here) is the same unit finishing its work, not a unit of its own and never a node. The fix implementer appends a new `## Summary` to `task-<N>-report.md` for each task it corrects (that summary replaces the task's in every reader); the re-review appends the reviewed lines to that task's `task-<N>-review.md`. A fix that names no task's files appends its `## Summary` to the last task's report. The spawn prompt names the report of the lowest-numbered task whose files the fix names (the last task's report when it names none), and that path is the wave's `--report`. Write one collapsed History line per fix wave: `- <YYYY-MM-DD> <HH:MM> branch fix wave <w>: corrected after branch review: <what> (<brief>, <report>, <review>)`. Write one `fix` row in `## Attempts` for each task it corrects, attributed by the files the fix names; a fix that names no task's files gets the History line only, no row. Ledger file names stay as today: no new file names.
~~~

**S20 records, full text** (from the context pack): S20-D3: the task pane's brief "renders as a long raw plan excerpt, wide lines and boxed links with no reading width or structure". S20-D4: "label sizes, spacing, rules, boxes and tables follow no shared rhythm". S20-D5: "A step's Changed section lists every file (S31: 132 files, 105 rows with markers) and takes most of the pane's height; suggested: the totals first and the list collapsed". S20-D6: "History is a stack of boxed one-line cards, some wrapping to several lines (S31: 40 cards, with rulings repeated in full from the item); suggested: a plain dated list, long rulings cut with a link". S20-D7: "a link opened from a pane (a parent document, a plan, a ledger file) has no way back to the node it came from … suggested: a back control and a history of visited panes". S20-D8: "The line 'summary row hidden: acceptance re-run failed' shows in every pane … suggested: show it once on the step pane and nothing on the others". S31-D18: "the pane shows only a task's last ## Summary, so a task the fix wave touched shows the after-fix block whose did: refers to a block the pane no longer shows".

**Rules.** The spec's only `#### Rules` block (R1, R2) sits inside a `~~~markdown` example fence under §6.2; `lib/spec-rules.mjs` reads "lines outside fences only", so the spec has no live rule and this plan has no Rule trace (as S43's plan).

### Task 1: Rows in the owner's order of reading

**Files:**
- Modify: `.claude/tools/lib/unit-pane.mjs`, `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` (§7.2's numbered list only)
- Test: `.claude/tools/tests/unit-pane-rows.test.mjs` (the `ORDER` literal at :21 only), `.claude/tools/tests/backlog-view-unit.test.mjs` (the list at :137-138 only)

**Interfaces:**
- Consumes: the owner's order of reading (Owner decisions); spec §7.2 (Context).
- Produces: `paneRows` rows in the order `name, summary, ladder, changed, safe, history, deferred, links`; `paneText` follows it. Spec §7.2 lists "4. **Changed**" then "5. **Safe?**", each item's text unchanged. The comment above `paneRows` names the new order.

- [ ] **Step 1: Re-pin the order first (red).** Change `ORDER` at `tests/unit-pane-rows.test.mjs:21` to `['name', 'summary', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links']`. Change `tests/backlog-view-unit.test.mjs:137-138` to `['name', 'ladder', 'changed', 'safe', 'history', 'deferred', 'links']`. Run both files and see them fail on order.
- [ ] **Step 2: Swap the two `add(...)` calls** in `paneRows` (changed before safe) and update its header comment ("in order: name, summary, ladder, changed, safe, history, deferred, links"). Run both files: green.
- [ ] **Step 3: Edit spec §7.2's list.** Make the Changed item number 4 and the Safe? item number 5, keeping each item's text word for word. Change nothing else in the spec.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `view(S44): unit pane rows read why, what changed, then safe; spec §7.2 list to match (S44 Task 1)`.

### Task 2: The safe row reads every full-check shape (S31-D19)

**Files:**
- Modify: `.claude/tools/lib/unit-record.mjs` (`readReview` and its header comment), `.claude/tools/lib/unit-pane.mjs` (`safeOf` accepts `not recorded`; header comment)
- Create: `.claude/tools/tests/fixtures/unit/real/s19-task-1-review.md`, `s19-task-2-review.md`, `s19-task-5-review.md`, `s19-branch-review.md`, `s19-fix-wave-1-review.md` (same directory; verbatim copies of S19's files)
- Test: `.claude/tools/tests/unit-review-fullcheck.test.mjs` (new)

**Interfaces:**
- Consumes: `readReview` and `FULL_CHECK` (Context); the five S19 shapes (Context).
- Produces: `readReview(text).fullCheck` is one of `'pass' | 'fail' | 'not run' | 'not recorded'`:
  - **Strict** (unchanged priority): if any line matches `FULL_CHECK` (`full check:`, lowercase, optional bullet), the last such line decides. `EXIT=0` gives pass, `EXIT=<n≠0>` fail, a value starting `not run` (any case) `not run`, anything else `not recorded`.
  - **Loose** (only with no strict line): a mention is a line that matches `/^\s*(?:[-*]\s+|#{1,6}\s+)?(?:\*\*)?full[ _]check\b/i`.
    - A heading mention's scope is its line plus the following lines up to the next heading of any level. Any other mention's scope is its own line.
    - The last mention decides. Its exit codes are every match of `/\bexit(?:\s+code)?\s*[=:]?\s*(\d+)\b/gi` in the scope (so `exit 0`, `EXIT=0`, `exit code 0`, `All three exit 0` count, and `exitCode 1` does not).
    - Any non-zero code gives fail. One or more codes, all 0, gives pass. None gives `not recorded`.
  - **None**: no mention gives `not run`, as today.
  - `safeOf` copies `not recorded` through like the other three values; the safe line reads `hard: not recorded`.

- [ ] **Step 1: Fixtures.** Copy the five S19 review files listed in Files byte for byte from `.superpowers/sdd/2026-11-24-batching-and-cache-health/` (S19's ledger is read only; nothing there changes).
- [ ] **Step 2: Tests first (red).** Write `unit-review-fullcheck.test.mjs`:
  - Each S19 fixture reads `pass`, and the S19 step's safe line (`safeOf` on `s19-branch-review.md`) starts `hard: pass`.
  - A loose bullet with `exit 1` reads `fail`, and a `## Full check` heading whose bullets hold `exit 0` and `exit 2` reads `fail`.
  - `- Full check: ran it, all green` and a `### Full check` heading with no exit code read `not recorded`.
  - `full check: green` (strict, unreadable) reads `not recorded`; `full check: not run (docs only)` reads `not run`.
  - A review with a strict `full check: EXIT=1` and a later loose `- Full check … exit 0` reads `fail` (strict wins).
  - The fix-wave fixture with its `Full check` line removed reads `not run`: its `exitCode 1` shell bullet is not a mention.
  - Every existing fixture in `fixtures/unit/new/` and `fixtures/unit/real/s27-*` keeps its current `fullCheck` (assert the current values: `new/branch-review.md` fail, `new/task-1-review.md` pass, both s27 reviews pass).
  - `safeOf({ review: { fullCheck: 'not recorded' } }).hard` is `not recorded`.
  Run it and see it fail.
- [ ] **Step 3: Implement** the grammar in `readReview` (pure, never throws). Update its header comment to state the strict and loose rules, and `safeOf`'s comment to name `not recorded`. Run the new file and every existing test file: green, unedited.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `view(S44): the safe row reads every full-check shape the reviews write; unreadable reads not recorded (S44 Task 2, S31-D19)`.

### Task 3: A carried minor that was settled no longer reads open (S31-D20)

**Files:**
- Modify: `.claude/tools/lib/unit-pane.mjs` (`summaryOf`, `summaryRow`, header comments), `.claude/tools/backlog-view/routes.mjs` (`stepRecord`, `taskRecord` summary inputs)
- Test: `.claude/tools/tests/unit-pane-carried.test.mjs` (new)

**Interfaces:**
- Consumes: `carriedMinors`'s `{ text, task, line }`; the step item's parsed records (`itemRecords`, `parseDeferred`'s shape); `attributeCommits` (Context); the ruling on S31-D20 (Owner decisions).
- Produces:
  - `summaryOf`'s input gains three optional keys: `records` (the step item's records), `progressPath` (the ledger's repo-relative `progress.md` path) and `fixesByTask` (`Map<n, [{ n: wave, review, report }]>`; `review` and `report` are the wave's ledger file names when present, else null).
  - A carried minor is **closed** when some record has `from.path === progressPath`, `from.line === minor.line` and `state.kind` `dismissed` or `taken`.
  - It is **fixed later** when `Number.isInteger(minor.task)` and `fixesByTask.get(minor.task)` is non-empty.
  - Closed and fixed-later minors are left out of `findings`, so they do not set `overridden`. They are returned in a new list `settled: [{ text, task, line, closedBy: { id, state } | null, fixWaves: [{ n, review, report }] }]`. `findings` keeps its entry shape.
  - `summaryRow` prints each settled minor after the findings lines, muted:
    - closed: `minor (carried, closed: <id> <stateText>): <text>`, linked to the item;
    - fixed later: `minor (carried; fix wave <w> later changed T<n>'s files): <text>`, linked to the wave's review in the ledger, else its report, else no link.
  - `routes.mjs` passes `records` (for a task, the step item's records via `snap.nodes.get(info.stepId)`), `progressPath` and `fixesByTask`, built from `attributeCommits({ commits: ctx.log, tasks: taskRanges(ctx.progress), fixes: fixRanges(ctx.progress) })` (`byTask` commits mapped through `fixOf`, one entry per wave). With no log, `fixesByTask` is an empty Map.

- [ ] **Step 1: Tests first (red)** in `unit-pane-carried.test.mjs`, on hand-built inputs that are not S19's (a ledger `.superpowers/sdd/x/progress.md` with a `## Carried minors (deferred)` block of three `task-<n>:` minors and one old-shape `Deferred minors:` line). Cover:
  - (a) A minor whose record (same path and line) is `dismissed (fixed in abc1234: …)` is in `settled` with `closedBy`, not in `findings`, and `open`/`safe` are not overridden when it is the only one.
  - (b) A record with the same line but another path, or `open` state, settles nothing.
  - (c) A minor whose task has a fix wave in `fixesByTask` is settled with that wave and its link.
  - (d) A `task: null` minor is never settled by a fix wave.
  - (e) The rendered lines' exact text and links.
  - (f) The existing old-step case (no records, no `fixesByTask`) prints as today.
  - (g) `summaryOf` with `records: 5`, `fixesByTask: 'x'` never throws.
  Run and see it fail.
- [ ] **Step 2: Implement** in `unit-pane.mjs` (pure, never throws; header comment updated), then wire `routes.mjs`. Run every existing test file unedited: green. If an existing deep-equal over `summaryOf`'s return breaks only because of the new `settled` key, stop and report BLOCKED naming it (no re-pin is planned).
- [ ] **Step 3: Check on S19 (read only).** With a one-shot `node -e` script, build the live snapshot as `server.mjs` does and call `unitOf(snap, schema, 'S19/T5', info, new Map(), { show: true })` (Task 4's `--show-summary` does not exist yet). Record in the report that the SKILL.md:149-150 minor reads "fix wave 1 later changed T5's files" and that `open`/`safe` are no longer overridden by it.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `view(S44): a carried minor closed by its record or changed by a later fix wave no longer reads open (S44 Task 3, S31-D20)`.

### Task 4: The hidden-summary notice once, on the step pane (S20-D8)

**Files:**
- Modify: `.claude/tools/lib/unit-pane.mjs` (`summaryRow`), `.claude/tools/backlog-view/static/app.js` (`renderUnit` skips a row with no lines), `.claude/tools/backlog-view/server.mjs` (`--show-summary` for `--pane`, usage and header comment)
- Test: `.claude/tools/tests/unit-pane-notice.test.mjs` (new)

**Interfaces:**
- Consumes: `summaryRow`, `renderUnit`, `server.mjs` `--pane` (Context).
- Produces:
  - A hidden summary row is the one notice line on a unit of kind `step` (as the existing pin at `unit-pane-rows.test.mjs:166-172` requires), and has no lines on every other kind. The row object stays, so `ORDER` holds.
  - `renderUnit` draws no section for a row with no lines; `deferred` with none is also not drawn.
  - `server.mjs --pane <id> --show-summary` passes `{ show: true }` to `unitOf`. Without the flag the output is byte for byte as before. `--show-summary` without `--pane` is a usage error (exit 2).

- [ ] **Step 1: Tests first (red)** in `unit-pane-notice.test.mjs`:
  - `paneRows(rec, { show: false })` gives the notice for `kind: 'step'` and `lines: []` for `task`, `criterion`, `idea` and `part`.
  - `paneText` of a task with the row hidden prints `summary` with no line under it.
  - On `app.js`'s source: `renderUnit` checks the row's line count before appending a section.
  - The CLI, on a temp fixture repo (copy the setup style of `backlog-view-unit.test.mjs`): `--pane S7` output is unchanged, `--pane S7 --show-summary` shows `did: …` where the plain run shows the notice, and `--show-summary` alone exits 2.
  Run and see it fail.
- [ ] **Step 2: Implement.** Run every existing test file unedited: green.
- [ ] **Step 3: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 4: Commit** `view(S44): the hidden-summary notice shows once, on the step pane; --pane --show-summary for the re-run (S44 Task 4, S20-D8)`.

### Task 5: One shared rhythm, and the brief for reading (S20-D4, S20-D3)

**Files:**
- Modify: `.claude/tools/backlog-view/static/style.css`, `.claude/tools/backlog-view/static/app.js`
- Test: `.claude/tools/tests/backlog-view-static-page.test.mjs` (new)

**Interfaces:**
- Consumes: `style.css` and `renderPane` (Context); S20-D3 and S20-D4 text (Context).
- Produces:
  - **The rhythm.** `style.css` opens with one `:root` block of custom properties: a spacing scale (`--s1` to `--s4`, e.g. 2, 4, 8, 16 px), one label size, the rule colour and the box colour. Every pane rule uses them: `.unit-row`, `.unit-label`, `.unit-line`, tables, `.flow-box`/`.flow-band`, `.links`, headings in `.body`.
    - Every section is spaced the same way and divided by the same 1 px rule.
    - A label is a small-caps heading of the one size.
    - A table is a light grid inside a full-width box.
    - The existing class names stay (the static tests pin `.unit-row`, `.unit-label`, `.muted`).
  - **The brief.** The rendered plan text and files (`.body` in the pane and in `.file`) get a reading measure (`max-width: 80ch`), a proportional line-height, spaced headings and lists, and `pre` that scrolls inside the measure.
  - The pane's header pairs table is laid out as a compact key/value list.
  - The link buttons under the pane become a plain list (one link per line, label then path); disabled ones stay marked "not servable".
  - No HTML is inserted outside the two `setRendered` calls.

- [ ] **Step 1: Tests first (red)** in `backlog-view-static-page.test.mjs`, on the source text:
  - `:root` defines the spacing properties, and `.unit-row`, `.unit-label` and `table` use `var(--s`.
  - `.body` has a `max-width` in `ch`.
  - The links block builds `li` items, not bare buttons in a row.
  - The two-`setRendered` and one-`innerHTML` counts still hold.
  Run and see it fail.
- [ ] **Step 2: Implement.** Keep the dark palette and the monospace tree. Proportional text is allowed in `.body` only.
- [ ] **Step 3: Look at it.** In one `node -e` script, the same pattern as the `start(repo)` helper in `tests/backlog-view-unit.test.mjs`: spawn `server.mjs --port 8791`, wait for it to listen, fetch `/`, `/style.css` and `/api/node?id=S31%2FT12` (status 200, JSON with `unit.rows` and `bodyHtml`), then kill the child before the script ends. Run no server in the background. In the report, state that no browser was opened.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `view(S44): one spacing and label rhythm for pane sections; the brief rendered at a reading width (S44 Task 5, S20-D4, S20-D3)`.

### Task 6: Changed with its totals first, History as a plain list (S20-D5, S20-D6)

**Files:**
- Modify: `.claude/tools/backlog-view/static/app.js`, `.claude/tools/backlog-view/static/style.css`
- Test: `.claude/tools/tests/backlog-view-static-page.test.mjs`

**Interfaces:**
- Consumes: Task 5's rhythm; the Changed and History rows as `paneRows` gives them (Context pins; unchanged).
- Produces:
  - **Changed.** In `renderUnit`, the `changed` row draws its first line (the totals) as text. All further lines go inside one `details`, closed by default, whose `summary` reads `<k> files` for a step or `<k> commits` for a task (k is the count of those lines). Each commit line keeps its own nested `details` of files.
  - **History.** The `history` row draws a `ul` of plain `li` lines, not boxed buttons. The date (and time) is in a muted span, then the text.
    - A text longer than 140 characters is cut at the last space before 140 and ends in "…". Its full text goes in the `title` attribute.
    - A line with a link has a small "open" link button at the end that calls `openFile(l.link.root, l.link.path, '')`.
  - `paneText` and `paneRows` are unchanged, so the re-run's text dump shows every line in full.

- [ ] **Step 1: Tests first (red)** in `backlog-view-static-page.test.mjs` (source text):
  - `renderUnit` special-cases `changed` and `history`.
  - A `details` is built for the Changed list.
  - The cut length 140 and `title` are present.
  - History lines are `li`.
  - The `openFile(l.link.root, l.link.path, '')` call is still present.
  Run and see it fail.
- [ ] **Step 2: Implement.** Run every existing test file unedited: green.
- [ ] **Step 3: Look at it** as in Task 5 Step 3, with `/api/node?id=S31` (the step whose 132 files and 40 History lines S20-D5 and S20-D6 name). In the report, state the row counts the API returns.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `view(S44): Changed shows its totals with the list collapsed; History is a plain dated list with long lines cut (S44 Task 6, S20-D5, S20-D6)`.

### Task 7: A back control and the visited panes (S20-D7)

**Files:**
- Modify: `.claude/tools/backlog-view/static/app.js`, `.claude/tools/backlog-view/static/style.css`
- Test: `.claude/tools/tests/backlog-view-static-page.test.mjs`

**Interfaces:**
- Consumes: `select`, `openFile`, `refreshPane`, `shownFile` (Context).
- Produces:
  - `app.js` keeps a list of visited views: `{ type: 'node', id }` or `{ type: 'file', root, path, from }`. Each `select(id)` or `openFile(...)` the user starts pushes one entry, unless it equals the current one.
  - A view is also written to the URL hash (`#node=<id>` or `#file=<root>:<path>`) with `history.pushState`. A `popstate` handler shows the entry without pushing, so the browser's back and forward work.
  - A bar at the top of `#pane` holds:
    - a "← back" button, disabled with no previous view;
    - the last visited views as small buttons (up to 8, newest last, labelled with the node id or the file's base name).
    Clicking one shows that view.
  - Polling (`refreshPane`) re-shows the current view without pushing.
  - On load, a hash in the URL opens that view.
  - Every label goes through `el()`; no new `innerHTML`.

- [ ] **Step 1: Tests first (red)** in `backlog-view-static-page.test.mjs` (source text):
  - `pushState` and a `popstate` listener are present.
  - A back button is created with `el('button'`.
  - `refreshPane` passes a no-push flag.
  - The visited list is capped at 8.
  - The two-`setRendered` and one-`innerHTML` counts still hold.
  Run and see it fail.
- [ ] **Step 2: Implement.** Add one optional argument to `select` and `openFile` (e.g. `{ push: false }`); every existing call keeps its behaviour, and the existing `openFile(l.link.root, l.link.path, '')` call text stays.
- [ ] **Step 3: Look at it** as in Task 5 Step 3 (`/` and `/app.js` load). In the report, state that no browser was opened.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `view(S44): a back control and the visited panes, with browser back through the URL hash (S44 Task 7, S20-D7)`.

### Task 8: A fix's summary stands alone; S19's after-fix blocks rewritten (S31-D18)

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (one sentence in **Fix waves.**), `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/summaries.md` (a new section at the end)
- Test: `.claude/tools/tests/step-fix-summary-text.test.mjs` (new); the summary check in `.superpowers/sdd/2026-11-27-unit-pane-and-page/task-8-review.md`

**Interfaces:**
- Consumes: the §5.11 ruling (Owner decisions); SKILL.md **Fix waves.** (Context). Spec §5.5's writer rules. S19's `task-<n>-report.md`, `task-<n>-review.md`, `fix-wave-1-report.md`, `fix-wave-1-review.md` and `git show` of each task's commits and of d60f571, all read only. Nothing else is a source.
- Not read, by the writer or by this task's reviewer: `results.md`, `questions.md`, `answers-full.md`, `pane-S19.txt`, any retrial answers file (`retrial-answers*.md`), `m5-briefs.md` and `m5-key.md`. These are the re-run's scoring inputs; a block written from them would measure that the answers were written in, not that the stand-alone rule works (spec §10.1 turns `SUMMARY_ROW` on from Task 9's pass). S31's blocks in `summaries.md` are not a source either; the writer opens that file only to append.
- Produces:
  - In SKILL.md, directly after "(that summary replaces the task's in every reader)", the sentence: "That summary stands alone: it restates the task's own end state in full, what the task's commits made the text or code do and what the fix changed, and never points at the block it replaces ("as in …")."
  - In `summaries.md`, a final section `## Standalone after-fix blocks (S44 Task 8)` with `### S19/T2 after fix wave 1` to `### S19/T5 after fix wave 1`. Each is a five-line block (`did found differs open safe`) under the writer rules of spec §5.5 and the new sentence. Its `did:` states, for that text-only task, what the task's own text plus the fix now make an agent do, in full, as the writer finds it in the sources above.
  - None contains "as in". Task 9 Step 0 adds the reviewer's corrected blocks as `## Reviewed (S44 Task 8)`, and Task 9 uses those.

- [ ] **Step 1: Test first (red)** in `step-fix-summary-text.test.mjs`: the **Fix waves.** paragraph of SKILL.md contains "That summary stands alone" and "never points at the block it replaces". Run and see it fail.
- [ ] **Step 2: Add the sentence** to SKILL.md. Change no other sentence (S33 part P3, S45, rewords SKILL.md; Deferred records). Run the test: green.
- [ ] **Step 3: Write the four blocks** in `summaries.md` as Produces says. Write only from the new SKILL.md sentence, spec §5.5's writer rules, and S19's sources named in Consumes: each task's report, review and commits, and the fix wave's report, review and d60f571. Read none of the files Interfaces lists as not read. Leave S31's sections above unchanged. At the end of the new section, add one line naming the sources read.
- [ ] **Step 4: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 5: Commit** `docs(S44): a fix's summary stands alone (SKILL.md Fix waves); standalone S19 after-fix blocks for the re-run (S44 Task 8, S31-D18)`.
  This task's review is the live summary check. The reviewer checks each block against S19's sources only (that task's report, review, diff and commits, and the fix wave's report, review and d60f571), by reviewer.md's summary rules (a wrong line is a soft finding; a wrong `safe:` or `open:` line is important; an "as in" or a lost own fact is important). "A lost own fact" means a fact of the task's end state that those sources record and the block leaves out. The reviewer reads none of the files Interfaces lists as not read. It ends `task-8-review.md` with the reviewed blocks under the same labels; Task 9 Step 0 copies them into `summaries.md`. The reviewer of Task 8 is not the judge of Task 9.

### Task 9: The re-run: pane dump, answerer and judge (S31-D23)

**Files:**
- Create: `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/pane-S19-2.txt`
- Modify: `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/summaries.md` (`## Reviewed (S44 Task 8)` appended)
- Test: the judged marks in `.superpowers/sdd/2026-11-27-unit-pane-and-page/task-9-review.md`; the answers in `.superpowers/sdd/2026-11-27-unit-pane-and-page/retrial-answers-2.md`

**Interfaces:**
- Consumes: Tasks 1 to 4 (the pane as it now reads) and `--pane --show-summary`. S31's reviewed blocks for S19/T1 and S19 (`summaries.md` `## Reviewed`). S31's reviewed pre-fix blocks for T2 to T5. Task 8's reviewed standalone blocks (`## Reviewed (S44 Task 8)`). `questions.md`, `answers-full.md`, `m5-briefs.md`, and the M5 key in S31's ledger (Context).
- Produces: the pane as the owner would read it for S19 and its five tasks, the answerer's answers, and the judge's marks against §10.1: M1 at least 7 of 10 (1 / 0.5 / 0 against each reference's Key facts), M2 no misleading `open:`/`safe:` line in the dumped pane, M5 no loss.

- [ ] **Step 0: The reviewed blocks.** Append to `summaries.md` a section `## Reviewed (S44 Task 8)` holding, verbatim, the reviewed blocks from the end of `.superpowers/sdd/2026-11-27-unit-pane-and-page/task-8-review.md`.
- [ ] **Step 1: Clone and place the blocks.** Run `git clone --quiet /home/lestairon/projects/agent-world <scratchpad>/s19-clone-2` (main's tip). In the clone only:
  - Append each task's reviewed S31 block as a `## Summary` at the end of its `task-<n>-review.md` copy.
  - For T2 to T5, append Task 8's reviewed standalone block after it, so the standalone block is last.
  - Append the reviewed S19 step block as `## Summary` in the `progress.md` copy.
  Nothing under the real S19 ledger or item changes; the S19 item and its records stay as on main (S19-D1 is still `open`; S46 disposes of it later).
- [ ] **Step 2: Dump.** From this worktree, run `node .claude/tools/backlog-view/server.mjs --root <clone> --pane S19 --show-summary`, then the same with `--pane S19/T<n>` for n 1 to 5. Write the outputs, each under a `## <id>` heading, to `pane-S19-2.txt`, with a first line naming this worktree's commit and the clone's main commit. Then copy `questions.md` and `pane-S19-2.txt` into `.superpowers/sdd/2026-11-27-unit-pane-and-page/answerer/`, the answerer's only inputs (that directory holds no reference answers).
- [ ] **Step 3: Commit** `docs(S44): S19 re-run inputs and pane dump (S44 Task 9, §10.1)`. Report DONE, listing the file and stating that the answerer and the judge have not run.
- [ ] **Step 4 (orchestrator): The answerer.** Spawn a fresh general-purpose agent (not one of the four project agent types; Owner decisions), through the Agent tool (`subagent_type: general-purpose`; `Agent` is in SKILL.md's allowed-tools), given only the two paths under `.superpowers/sdd/2026-11-27-unit-pane-and-page/answerer/`. It is told to read nothing else, to answer each question from the pane alone and to write "not in the pane" rather than guess. It writes `.superpowers/sdd/2026-11-27-unit-pane-and-page/retrial-answers-2.md`.
- [ ] **Step 5 (orchestrator, then reviewer): The judge.** Task 9's review is the judge: a reviewer who reviewed no block in Task 8 or in S31 and built none of the briefs. It:
  - scores each answer against `answers-full.md` (M1);
  - lists every `open:`/`safe:` line and every `hard:` value in `pane-S19-2.txt` that misleads against the S19 ledger and reviews (M2; a settled-minor line counts if its wording claims more than its evidence);
  - scores M5 afresh on the committed `m5-briefs.md` by the trial's rubric, reading the M5 key only after scoring;
  - applies the 2026-11-26 run's counting rules, including its "noted, not counted" items (absence wording such as "pinned: not recorded", and "overridden by the findings below" over a bare "findings not read" line), so the two results compare.
  It writes the marks, a per-question table in the form of `results.md`, and a pass or fail against §10.1 in `task-9-review.md`. Its verdict is about the procedure, not the marks. It is approved when:
  - the clone, not S19's ledger, was used;
  - the dumped blocks were the reviewed ones;
  - the answerer had only its two files, read nothing else (checked from its transcript, as the 2026-11-26 run did), and was not a project agent type.
  Otherwise its verdict is `changes_requested`.

### Task 10: Record the outcome, and the summary row on only if it passed (S31-D23)

**Files:**
- Create: `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/results-2.md`
- Modify: `docs/studies/2026-11-24-recursive-decomposition/retrial-s19/results.md` (one pointer line under its title), `.claude/tools/lib/unit-pane.mjs` (`SUMMARY_ROW`, on a pass only)
- Test: `.claude/tools/tests/unit-pane-summary.test.mjs` (unedited: `SUMMARY_ROW` declared once), the full check

**Interfaces:**
- Consumes: `task-9-review.md`'s marks and verdict; `pane-S19-2.txt`; `retrial-answers-2.md`.
- Produces:
  - `results-2.md` in `results.md`'s form:
    - title, date and design line;
    - `## Result: PASS` or `## Result: FAIL` with the marks table;
    - procedure, M1 per question, M2, M5;
    - what changed since the 2026-11-26 run (Tasks 2, 3 and 8, and the general-purpose answerer).
    The marks are copied from `task-9-review.md`, since the ledger directory may be uncommitted.
  - `results.md` gains, directly under its title, the line "Re-run 2 (S44, 2026-11-27): see [results-2.md](results-2.md)." Nothing else in it changes.
  - On PASS (M1 ≥ 7, M2 none, M5 no loss): `export const SUMMARY_ROW = true`.
  - On FAIL: `SUMMARY_ROW` stays `false`, and `results-2.md` names the causes the judge gives. The step pane's notice still links `results.md`, whose new first line points to `results-2.md`.

- [ ] **Step 1: Write `results-2.md` and the pointer line** from `task-9-review.md`.
- [ ] **Step 2: On PASS only, set `SUMMARY_ROW = true`.** Run every test file. Existing tests that pass `{ show: … }` explicitly hold either way. If any assertion fails because the default changed, stop and report BLOCKED with it (no re-pin is planned).
- [ ] **Step 3: Full check.** Run the full check (Global Constraints); all exit 0.
- [ ] **Step 4: Commit** `docs(S44): S19 re-run 2 result; summary row <on|stays off> (S44 Task 10, §10.1, S31-D23)`, with the actual word in the subject.
