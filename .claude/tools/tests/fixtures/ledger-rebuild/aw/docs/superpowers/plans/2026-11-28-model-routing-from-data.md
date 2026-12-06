# Model Routing From Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the model table under **Model, on every spawn.** in `.claude/skills/step/SKILL.md` section 4 (lines 469-472, the two rows `sonnet` "a mechanical or single-file task; …" and `opus` "the planner; design judgment or multi-file integration; …") with the routing the model-routing study proposes (section 6, variant A): the implementer on `sonnet` when the task's `**Files:**` names at most 3 distinct paths, no Rust and no saboteur scope, else `opus`; the first review and the fix rounds on the implementer's model; re-reviews on `sonnet`; planner, saboteur and whole-branch review on `opus`. The "brief-size rule" the item's Scope names is written nowhere (study, Short answer; Context below), so the text replaced is this table and nothing else.

**Architecture:** Agent text only: one paragraph's table in SKILL.md section 4, pinned by a new text test in the project's `step-*-text.test.mjs` pattern. No tool code, no agent file, no view, no world code, no cargo. One task: the table, its trigger column and its pins are one paragraph of one file and cannot be tested apart (owner on S36: batch small work into as few tasks as it allows).

**Tech Stack:** Markdown agent text; Node 24 ESM tests with `node:test` and `node:assert/strict`, no dependencies.

**Spec:** `docs/studies/2026-11-28-model-routing/study.md` §6

**Backlog item:** S39

Change under test: model routing by the task's planned files (SKILL.md section 4 Model, on every spawn. table, study variant A)

## Owner decisions

- 2026-11-28 — ruling (planner) — adopt the study's variant A as the change under test, not B, C or D. Why: A is the only variant with a saving (10.74 to 19.54 dollars over 128 tasks) that keeps every Rust, economy and saboteur task on `opus`; B (the Scope's stated rule) saves −4.26 to 2.61, C moves 6 tasks that needed fixes under Opus, D saves nothing. Cost if wrong: the 3-file line is in-sample; the reversal checks below return the moved kinds to `opus`.
- 2026-11-28 — ruling (planner) — the first review of a Sonnet task runs on `sonnet` (the implementer's model), as practice already did 83 times (study §3). This departs from the owner's earlier standing word that reviews stay on Opus; no spec "decided" line forbids it, so it is a ruling here, and the orchestrator puts it to the owner with the step. Fallback if the owner refuses: variant D (every first review on `opus`), whose saving is −4.11 to 3.92 dollars, about nothing. Cost if wrong: a Sonnet first review missing an important finding an Opus review would have caught; reversal check 2 watches for it.
- 2026-11-28 — ruling (planner) — the study's clause "a first-try *unit* fault on a Sonnet task routes that task's next round to Opus" is dropped. Why: under variant A a Sonnet task's first reviewer is Sonnet, and all 7 Sonnet-reviewed own fix rounds were labelled *input* (study §3), so the clause could almost never fire; the existing rule (the third fix round moves up a tier) stays, and reversal check 1 counts fix rounds whatever their label. Cost if wrong: one Sonnet second fix round that an Opus round would have avoided, about 0.2 dollars.
- 2026-11-28 — ruling (planner) — "at most 3 files" is the count the study priced: the distinct backticked paths in the task's `**Files:**` block (Create, Modify and Test lines together, a path named twice counted once, a `:<lines>` suffix ignored), read from the plan revision in force when the task's first implementer spawns (`scripts/build.mjs`, Context). Why: a looser wording routes a different set of tasks than the one the saving was computed on. Cost if wrong: a few tasks routed differently from the study's.
- 2026-11-28 — ruling (planner) — no Haiku row, no shadow trial and no record of which tasks were "moved". Why: S34's one change per child step; a Haiku trial spends money and needs the owner's approval (study §4). Cost if wrong: about 0.25 dollars a step not saved.
- 2026-11-28 — ruling (planner) — close-out adds one new S34 child item (close-out hand-writes new child items, SKILL.md line 30), "Check the model routing against its reversal triggers", whose Scope carries the study's four triggers (§6, Context) read over the first 10 tasks implemented on `sonnet` whose `**Files:**` names 2 or 3 paths (reading: these are the tasks the old "multi-file goes to opus" judgment would have put on Opus and variant A moves to Sonnet). Why: the effect is far below what S35's marks can see (study §6), so it has to be judged by direct counts. Cost if wrong: one backlog item.

## Global Constraints

- Work only in the worktree `/home/lestairon/projects/agent-world/.worktrees/S39-model-routing-from-data`, branch `step/S39-model-routing-from-data`. Agent text and its text test only: `.claude/skills/step/SKILL.md` and the new `.claude/tools/tests/step-model-routing-text.test.mjs`. No tool code, no agent file (their `model:` lines are per-spawn defaults and stay), no view, no world code, no cargo.
- Edit only the table under **Model, on every spawn.** (SKILL.md lines 469-472). Keep, word for word: the heading paragraph "**Model, on every spawn.** Pass `model` explicitly; an omitted model silently inherits yours. The agent file's `model:` is only a default." and the closing paragraph "A task that needs a third fix round moves up a tier for that round. Never `fable` unless the owner asks." The other model mentions in SKILL.md (lines 252, 430, 451, 527, 630, 646) already agree with the new table and stay as they are.
- Existing tests pass unedited. Pins to keep: `step-orchestrator-text.test.mjs`:52-53 (they read `Never \`fable\` unless the owner asks.` and **Spawn and wait.** after **Model, on every spawn.**; keep the closing sentence's text and wrapping as it is), the `section(sec4, '**…**', '**Model, on every spawn.**')` slices in `step-unit-text.test.mjs`:117,135,162,193, `step-backlog-write-text.test.mjs`:80 and `step-orchestrator-text.test.mjs`:133 (the heading text must stay exactly `**Model, on every spawn.**`), and `step-lanes-text.test.mjs`:395 (`the third round moves up a tier`, section 7 text, not touched). A pin the new text breaks that this plan does not name is a stop (`DONE_WITH_CONCERNS`), never a silent test edit.
- No new backticked word in SKILL.md may be a repo path that does not exist (`preflight.mjs` reports `missing-path`); `crates/` exists, a word with `*` is skipped.
- Change under test: model routing by the task's planned files (SKILL.md section 4 Model, on every spawn. table, study variant A). Close-out copies this line into the item's `## Scope`, and also hand-writes the reversal-check S34 child item (`## Owner decisions`, last ruling); no task edits the item.
- Full check before the commit, from the worktree root, all exit 0:
  - `node --test '.claude/tools/tests/*.test.mjs'`
  - `node .claude/tools/backlog-check.mjs --check`
  - `node .claude/tools/preflight.mjs`
  - `node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-11-28-model-routing-from-data.md`
- The "no writes" server tests flake on `.git/objects/maintenance.lock` churn (S43-D3); a failure there alone is re-run once and recorded, not fixed here.

## Review Focus

1. The landed table is Task 1's target text, word for word or with a wrapping change only. In particular the implementer row's file count says exactly what the study priced (distinct backticked paths, Create, Modify and Test together, the revision at the first implementer spawn), and the Rust and saboteur clauses send every `crates/`, `.rs` and section 5 item 2 path to `opus`.
2. No row contradicts another sentence of SKILL.md (line numbers on f0296ce, before the edit): the planner spawns at 430 (**At the cap.**) and 451 (**Amendment.**), the branch review at 527 (section 5 item 1), the catch-up implementer and reviewer at 630 and 646 (section 7 **Catch-up.**), the measurement implementer at 252 (**Lanes.**), and the third-round rise at 474 and 489.
3. The new pins read the new table, not words old text elsewhere already meets: each is taken from the slice from `| Spawn | Model | Moves up when |` to the next blank line, and the refusal pins (`mechanical or single-file`, `multi-file integration`, `review of a risky diff`) run over that slice.
4. Nothing beyond the table changed: no Haiku, no new paragraph, no agent file.

## Deferred records

- S28-D2 — left — `.claude/tools/tests/step-read-ahead-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S28-D5 — left — `.claude/tools/tests/step-unit-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D1 — left — `.claude/tools/tests/step-lanes-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D2 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D3 — left — `.claude/tools/tests/step-lanes-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D5 — left — `.claude/tools/tests/step-lanes-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D7 — left — `.claude/tools/tests/step-lanes-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D8 — left — `.claude/tools/tests/step-lanes-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S26-D9 — left — `.claude/tools/tests/step-lanes-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S29-D1 — left — `.claude/tools/tests/spec-rules.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S29-D6 — left — `.claude/tools/tests/rules-compat.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S29-D8 — left — `.claude/tools/tests/planner-checks-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S29-D9 — left — `.claude/tools/tests/rules-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S25-D9 — left — `.claude/tools/tests/plan-deferred.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S25-D13 — left — `.claude/tools/tests/step-deferred-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S25-D17 — left — `.claude/tools/tests/step-deferred-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S25-D18 — left — `.claude/tools/tests/deferred-backfill.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S27-D3 — left — `.claude/tools/tests/cargo-run-gate.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S27-D4 — left — `.claude/tools/tests/read-log.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S27-D7 — left — `.claude/tools/tests/step-measures-cli.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S32-D1 — left — `.claude/tools/tests/orchestrator-measures.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S32-D13 — left — `.claude/tools/tests/step-orchestrator-text.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S32-D18 — left — `.claude/tools/tests/step-resume.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S30-D1 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S43-D3 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S43-D4 — left — `.claude/tools/tests/view-ledger.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S44-D2 — left — `.claude/tools/tests/unit-pane-carried.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S44-D4 — left — `.claude/tools/tests/unit-pane-notice.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S45-D1 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S45-D2 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S35-D1 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S35-D5 — left — `.claude/tools/tests/step-quality.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S35-D8 — left — `.claude/tools/tests/backlog-view-rules.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S35-D11 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S36-D3 — left — `.claude/tools/tests/backlog-write.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S36-D4 — left — `.claude/tools/tests/backlog-write-step.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S36-D5 — left — `.claude/tools/tests/backlog-write-step.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S36-D7 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S36-D8 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S36-D9 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S36-D10 — left — `.claude/skills/step/SKILL.md` is edited here only at **Model, on every spawn.**; this wording record is not fixed, since each S34 child step carries one change under test (S34 Decisions 2026-11-26)
- S31-D5 — left — `.claude/tools/tests/view-tree-unit.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S31-D13 — left — `.claude/tools/tests/backlog-view-static-unit.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S48-D3 — left — `.claude/tools/tests/unit-pane-written.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S49-D4 — left — `.claude/tools/tests/backlog-view-static-panes.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S49-D6 — left — `.claude/tools/tests/pane-golden.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)
- S47-D2 — left — `.claude/tools/tests/backlog-view-static-page.test.mjs` is not edited here (it shares `.claude/tools/tests/` with this plan's new test file)

### Context

**SKILL.md section 4, the text being replaced** (lines 466-476 on main f0296ce):

~~~text
466: **Model, on every spawn.** Pass `model` explicitly; an omitted model silently
467: inherits yours. The agent file's `model:` is only a default.
468: 
469: | Model | When |
470: |---|---|
471: | `sonnet` | a mechanical or single-file task; a scoped re-review of a small fix diff |
472: | `opus` | the planner; design judgment or multi-file integration; anything touching ledger, Spark-metering or state-hash code (so the saboteur); the whole-branch review; review of a risky diff |
473: 
474: A task that needs a third fix round moves up a tier for that round. Never
475: `fable` unless the owner asks.
476: 
~~~

**SKILL.md section 5 item 2, the saboteur scope the new row points at** (lines 535-536):

~~~text
535: 2. If the range changes `crates/world-core/src/ledger*`, Spark metering or the
536:    state hash, spawn `saboteur` with the plan path, range and digest. A
~~~

**SKILL.md line 30, who writes new child items and the Change under test line:** "Every item, ledger and index write this skill names, except the step `## Summary`, `Change under test:` and new child items, is one call `… backlog-write.mjs …`". Section 6 **Change under test.** (lines 557-561): a child step of S34 "changes one thing in pipeline text or tools, and close-out makes sure its item's `## Scope` holds one line `Change under test: <what>` … before `close-measures.mjs` runs".

**Other model mentions in SKILL.md, unchanged:** 252 lanes measurement `implementer` (`sonnet`); 430 re-specify `planner` (`opus`); 451 amend `planner` (`opus`); 527 branch `reviewer` (`opus`); 630 catch-up `implementer` (`sonnet`); 646 catch-up reviewer "`sonnet` unless the catch-up diff touches economy or saboteur scope, then `opus`"; 488-490 "fix rounds number at most 3, then the step stops (**At the cap.** does not apply), and the third round moves up a tier, as **Model, on every spawn.** says".

**Agent files, unchanged:** `.claude/agents/implementer.md`:4 `model: sonnet # default; the orchestrator overrides per spawn`; `reviewer.md`:4 and `planner.md`:4 `model: opus # default; …`; `saboteur.md`:4 `model: sonnet # default; …`. No other agent text names a model.

**Existing pins on this paragraph** (`.claude/tools/tests/step-orchestrator-text.test.mjs`):

~~~js
52:  assert.ok(sec4.indexOf('**Spawn and wait.**') > sec4.indexOf('Never `fable` unless the owner asks.'), 'after the model table')
53:  assert.ok(sec4.indexOf('**Spawn and wait.**') > sec4.indexOf('**Model, on every spawn.**'))
~~~

No test pins `mechanical or single-file`, `multi-file integration`, `Spark-metering or state-hash` or `risky diff` (grep of `.claude/tools/tests/`, 2026-11-28). `preflight.test.mjs`:189 shows backticked model names are not reported as paths.

**Study, Short answer, on the rule the Scope names:**

- **The "brief-size rule" is not written anywhere except S39's own Scope line.** It does not appear in SKILL.md, the memory files, the plans, the ledgers or the studies. Its stated trigger, "Opus at 3+ .claude files or over 12k characters", matched the model actually used for 106 of 154 tasks (69%). Only **one** brief in 154 exceeds 12k characters, so in practice the rule is the file count alone. What was practised is the memory note's "Opus for pin-heavy or multi-file work, Sonnet for mechanical single-file tasks", applied by hand. Section 6 prices the stated rule: it would change task cost by −2.6 to +4.3 dollars over 128 tasks. That is nothing.

**Study §3, fault labels:**

- **Fault labels follow the reviewer's model.** Of the 13 own fix rounds, the 7 first reviewed by Sonnet were all labelled input and the 6 first reviewed by Opus were all labelled unit (results.json q3_fault_by_reviewer). This includes S31 T4 (Sonnet implementer, Opus reviewer: unit) and S31 T1 (Opus implementer, Sonnet reviewer: input). So Sonnet reviewers blamed the plan and Opus reviewers blamed the work.
  - Neither label was checked against the cases here.
  - This matters for any reviewer swap, Haiku included. The fault field feeds planner amends and S35's records, so a change of reviewer model can change what is counted as "the plan was wrong".

**How the study counted a task's files** (`docs/studies/2026-11-28-model-routing/scripts/build.mjs`:125-142; the plan text is the revision committed before the task's first implement spawn):

~~~js
  if (!m) return null
  const sec = m.split(/^(?=## )/m)[0]
  const fi = sec.search(/\*\*Files:?\*\*:?/)
  let files = []
  if (fi >= 0) {
    const lines = sec.slice(fi).split('\n'); const block = [lines[0]]
    for (const l of lines.slice(1)) { if (/^\s*$/.test(l) || /^\*\*/.test(l) || /^#/.test(l) || /^- \[ \]/.test(l)) break; block.push(l) }
    files = [...new Set([...block.join('\n').matchAll(/\x60([^\x60\s]+\.[A-Za-z0-9]+|[^\x60\s]+\/)(?::[\d-]+)?\x60/g)].map((x) => x[1]))]
  }
  return { chars: sec.length, kind: kindOfFiles(files.map((f) => ({ f, a: 1, d: 0 }))), files: files.length, files_claude: files.filter((f) => f.startsWith('.claude/')).length, files_found: fi >= 0 ? 1 : 0, sab_text: /saboteur/i.test(sec) ? 1 : 0 }
}
const planCache = new Map()
function planAt(planPath, ms) {
  const key = planPath + '|' + ms
  if (planCache.has(key)) return planCache.get(key)
  let txt = null
  try { const h = git('rev-list', '-1', '--before=' + new Date(ms).toISOString(), AT, '--', planPath).trim(); if (h) txt = git('show', h + ':' + planPath) } catch {}
  planCache.set(key, txt); return txt
~~~

**Study ## 6. Proposed routing table (question 6)

Inputs are the ones known at spawn time: the plan's **Files:** for the task (count, paths, kind), saboteur scope, the fix round and the spawn kind. Brief size is not used, because only 1 of 154 briefs passed 12k.

| spawn | model | trigger to move up |
|---|---|---|
| planner | opus | — |
| implementer | sonnet when **Files:** names ≤ 3 files, no path under crates/ or *.rs, and no saboteur scope; else opus | a third fix round moves up a tier (as now); a first-try *unit* fault on a Sonnet task routes that task's next round to Opus (not priced) |
| first task review | the implementer's model | Opus when the task has saboteur scope or touches pinned values (not priced) |
| re-review of a fix diff | sonnet | — (Haiku only after the shadow trial in section 4) |
| saboteur, branch review | opus | — |
| branch re-review | sonnet | opus when the branch fix touched more than one task (not priced) |

**Expected effect on S21 to S47** (128 tasks, 117.13 dollars own, 58.56 advisor). Each moved pass is replaced by the other model's observed median or mean in its brief tercile:

| variant | moved | saving (dollars, range) | per step | tasks moved to Sonnet that had a fix (or important+) under Opus |
|---|---|---|---|---|
| A: the table above | 31 impl to Sonnet, 17 to Opus; reviews follow | 10.74 to 19.54 | 0.63 to 1.15 | 2 (2) |
| B: the stated rule (3+ .claude files or 12k characters) | 13 to Sonnet, 23 to Opus | −4.26 to 2.61 | −0.25 to 0.15 | 1 (1) |
| C: everything on Sonnet but Rust and saboteur | 56 to Sonnet | 34.49 to 45.43 | 2.03 to 2.67 | 6 (6) |
| D: as A, but every first review on Opus | 31 to Sonnet, 17 to Opus, 71 reviews to Opus | −4.11 to 3.92 | −0.24 to 0.23 | 2 (2) |

- Variant A prices only the first column: implementer and first review both by the 3-file rule. The three "not priced" clauses are not in its figures; no population task had saboteur scope.
- **The 3-file line was chosen after seeing these data.** A and B differ mainly in which side of the line 3 files falls, so A's figure is in-sample and optimistic. The reversal triggers below are what guard it.
- A saves 9% to 17% of task own spend, or 6% to 11% with advisor. C is the upper bound and moves 6 tasks that needed fixes under Opus onto Sonnet.
- None reaches S35's roughly 50% per-task threshold, so the marks will not see any of these. The effect has to be read from direct counts.
- **What these figures cannot price** is the risk side: extra fix rounds or escapes on moved tasks. That is the reversal triggers' job.

**Reversal triggers** a later step can test, over the first 10 tasks that variant A moves to Sonnet (tasks that the old judgment would have put on Opus):
1. Two or more of them need an own fix round, whatever its fault label (the label follows the reviewer's model, section 3). Over 128 tasks, Opus had 6 own fix rounds in 70 and the 31 moved tasks had 2. When the trigger fires, return those planned kinds to Opus.
2. Any important+ branch-review finding is named on a moved task.
3. The moved tasks' implement-plus-review cost exceeds the Opus median of their brief tercile. That would mean Sonnet churned and the saving is gone.
4. For the cache: if a step shows more than 0.5 dollars of cold-by-other-model excess (about seven times today's per-step figure), group same-model spawns back to back.**

### Task 1: Route spawns by the task's planned files

**Files:**
- Modify: `.claude/skills/step/SKILL.md`
- Create: `.claude/tools/tests/step-model-routing-text.test.mjs`
- Test: `.claude/tools/tests/step-model-routing-text.test.mjs`

**Interfaces:**
- Consumes: SKILL.md lines 466-476 and 535-536 (Context); the study's §6 table and the file count of `build.mjs` (Context).
- Produces: the **Model, on every spawn.** table with seven spawn rows and a "Moves up when" column; a text test that pins it.

- [ ] **Step 1: Write the failing test.** Create `.claude/tools/tests/step-model-routing-text.test.mjs` (header like `step-close-measures-text.test.mjs`: `node:test`, `node:assert/strict`, `readFileSync(here + '../../skills/step/SKILL.md')`). Let `sec4` be the text from `## 4. Tasks` to `## 5.`, and `table` the raw slice of `sec4` from `| Spawn | Model | Moves up when |` to the next `\n\n` (the header, the separator and the seven rows, nothing else; the closing sentence wraps `Never` / `\`fable\`` across lines 474-475, so it is no anchor). Tests:
  - "the model table has the header and seven rows": `table` includes `| Spawn | Model | Moves up when |`, and the count of lines starting `| ` after the separator row is 7;
  - "the implementer row routes by the planned files": the row starting `| \`implementer\` for a task |` includes `at most 3 distinct paths`, `Create, Modify and Test together`, `a path named twice counts once`, `the plan revision in force when the task's first implementer spawns`, `\`crates/\``, `\`.rs\``, `section 5 item 2's saboteur scope` and `otherwise \`opus\``;
  - "reviews and fix rounds follow the implementer": the rows starting `| first review of a task |` and `| fix round of a task |` each include `the task's implementer model`; the first-review row includes `a pinned value`;
  - "re-reviews on sonnet, branch work on opus": the row `| re-review of a fix diff |` includes `\`sonnet\``; the row `| \`saboteur\`, whole-branch review |` includes `\`opus\``; the row `| branch re-review |` includes `\`sonnet\`` and `more than one task`; the row `| \`planner\` |` includes `\`opus\``;
  - "the old judgment rows are gone": `table` includes none of `mechanical or single-file`, `multi-file integration`, `review of a risky diff`, `haiku`;
  - "the paragraphs around the table are unchanged": `sec4` includes `**Model, on every spawn.** Pass \`model\` explicitly; an omitted model silently` and `A task that needs a third fix round moves up a tier for that round. Never` (compare with whitespace collapsed to one space).
- [ ] **Step 2: Run it and see it fail.** `node --test .claude/tools/tests/step-model-routing-text.test.mjs`: every test but the last fails.
- [ ] **Step 3: Replace the table.** Replace SKILL.md lines 469-472 (the header row, the separator and the two rows) with this table, each row on one line; leave line 466-468 and 474-475 as they are, with one blank line on each side of the table:

~~~text
| Spawn | Model | Moves up when |
|---|---|---|
| `planner` | `opus` | — |
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, and none in section 5 item 2's saboteur scope; otherwise `opus` | the third fix round |
| first review of a task | the task's implementer model | `opus` when the plan names a pinned value the task changes (golden hash, schema version, bindings, prompt caps) |
| fix round of a task | the task's implementer model | the third fix round |
| re-review of a fix diff | `sonnet` | — |
| `saboteur`, whole-branch review | `opus` | — |
| branch re-review | `sonnet` | `opus` when the branch fix wave changed files of more than one task |
~~~

- [ ] **Step 4: Run the test, then the full check** (Global Constraints). The new test passes, `node .claude/tools/preflight.mjs` exits 0, and every existing test passes unedited.
- [ ] **Step 5: Commit.** `git add .claude/skills/step/SKILL.md .claude/tools/tests/step-model-routing-text.test.mjs` and commit with the message `S39 T1: route spawns by the task's planned files (study variant A)`.
