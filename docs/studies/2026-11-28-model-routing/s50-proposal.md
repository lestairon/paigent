# agent-world:S50 proposal: what the reversal triggers say about agent-world:S39's routing (2026-11-30)

**Status:** proposal for the owner's ruling; nothing here is in force.

Findings: [s50-findings.md](s50-findings.md). Every figure below comes from `node docs/studies/2026-11-28-model-routing/scripts/s50-check.mjs` (triggers 1 to 3) or `node docs/studies/2026-11-28-model-routing/scripts/s50-cache.mjs` (trigger 4), run from the worktree root, as the findings section named beside it says; a figure taken from the study names `study.md` and its section; a figure computed here from findings figures says so. Nothing here is transcript text.

## 1. Verdicts

Trigger | verdict | deciding count | side count | findings
--- | --- | --- | --- | ---
1. own fix round, 2 or more of the ten | not fired | 0 of 10 own fix rounds (threshold 2) | 2 tasks with any `fix` row in `## Attempts`: agent-world:S40 T2, agent-world:S52 T2 (the wider reading would fire it) | section 2
2. important+ branch finding named on one of the ten | **fired** | 1 important finding (agent-world:S40's) naming tasks of the ten: T1, T2, T3 and T7 | `branch_important` split: 0.333 each on agent-world:S40 T1, T2, T3, 0 on the other seven | section 3
3. cost above the Opus tercile median | not fired | 4.2860 summed own dollars against 10.84 summed benchmarks | 0 of 10 tasks over their own benchmark | section 4
4. cold-by-other-model excess over 0.5 dollars in a step | not fired | highest deciding step agent-world:S52 0.0559 dollars (agent-world:S40 0.0515, agent-world:S51 0.0148) | highest side step agent-world:S75 0.0525; none "cannot test" | section 5

One trigger fired, trigger 2. The pinned reading of trigger 1 is the one the plan fixed before the data (findings section 2); the wider reading is put to the owner in section 4, question 5.

## 2. The fired trigger

### 2.1 Trigger 2: what fired it

- **The finding.** agent-world:S40's `branch-review.md` holds one important finding and no critical one (findings section 3). It says the `flagged` regex of `lib/review-passes.mjs` (`FLAG_LINE`, given verbatim in agent-world:S40's plan at line 494) also matched bullets that report there is no finding, so rebuilding agent-world:S40's own ledger gave T3's prep as stale where SKILL.md's rule gives used. Its verdict was `changes_requested`, fault label `input`. One branch fix wave (commit 4f4c00d) fixed it, changing `lib/review-passes.mjs`, `review-passes.test.mjs` and two fixture lines of `ledger-derive.test.mjs` (agent-world:S40's ledger, `branch-review.md` and `task-2-review.md`, "Fix wave 1 re-review"). Steps agent-world:S51 and agent-world:S52 hold minor findings only (findings section 3).
- **Which of the ten it names** (findings section 3, the "hit" lines), with the kind of each task's planned paths. The kinds are from `kindOfFiles` in `.claude/tools/lib/task-commits.mjs`, run on each task's non-test plan paths with a weight of 1 per path (the function weights by changed lines, which a plan does not give). Command, run from the worktree root (the ten tasks' plan paths are those of findings section 1, "The ten's plan paths"; the last three columns are the path-clause checks used in section 3):

  ```text
  node --input-type=module -e 'import {kindOfFiles} from "./.claude/tools/lib/task-commits.mjs"; const ten={"S40 T1":[".claude/agents/reviewer.md",".claude/tools/tests/reviewer-pass-lines-text.test.mjs"],"S40 T2":[".claude/tools/lib/review-passes.mjs",".claude/tools/tests/review-passes.test.mjs"],"S40 T3":[".claude/tools/lib/ledger-derive.mjs",".claude/tools/tests/ledger-derive.test.mjs"],"S40 T4":[".claude/tools/lib/ledger-rebuild.mjs",".claude/tools/tests/ledger-rebuild.test.mjs"],"S40 T5":[".claude/tools/backlog-write.mjs",".claude/tools/tests/backlog-write-rebuild.test.mjs"],"S40 T6":[".claude/tools/step-resume.mjs",".claude/tools/tests/step-resume.test.mjs"],"S40 T7":[".claude/skills/step/SKILL.md",".claude/tools/tests/step-rebuild-text.test.mjs"],"S40 T8":[".claude/tools/tests/ledger-rebuild-real.test.mjs",".claude/tools/tests/fixtures/ledger-rebuild/s39/"],"S51 T2":[".claude/agents/planner.md","docs/superpowers/specs/2026-11-24-split-during-planning-design.md",".claude/tools/tests/planner-size-text.test.mjs"],"S52 T2":[".claude/tools/backlog-view/static/app.js",".claude/tools/backlog-view/static/style.css",".claude/tools/tests/backlog-view-static-role.test.mjs"]}; for (const [k, ps] of Object.entries(ten)) console.log(k+" | "+kindOfFiles(ps.map(f => ({f, a: 1, d: 0})))+" | mjs "+ps.some(p => /\.mjs$/.test(p) && !p.startsWith(".claude/tools/tests/"))+" | md "+ps.some(p => /\.md$/.test(p))+" | view "+ps.some(p => p.includes(".claude/tools/backlog-view/") || /\.css$/.test(p)));'
  ```

  Output, exactly as printed; the second column equals the `task_kind` column of findings section 1 (taken from the commits) for all ten:

  ```text
  S40 T1 | text | mjs false | md true | view false
  S40 T2 | tool | mjs true | md false | view false
  S40 T3 | tool | mjs true | md false | view false
  S40 T4 | tool | mjs true | md false | view false
  S40 T5 | tool | mjs true | md false | view false
  S40 T6 | tool | mjs true | md false | view false
  S40 T7 | text | mjs false | md true | view false
  S40 T8 | none | mjs false | md false | view false
  S51 T2 | text | mjs false | md true | view false
  S52 T2 | view | mjs false | md false | view true
  ```

  Task | named by | planned kind | note
  --- | --- | --- | ---
  agent-world:S40 T2 | path `.claude/tools/lib/review-passes.mjs`, and by task | tool | where the defect sits: the regex is in T2's file
  agent-world:S40 T3 | by task | tool | the symptom: T3's prep value came out stale on rebuild
  agent-world:S40 T1 | path `.claude/agents/reviewer.md`, and by task | text | named in passing, as the source of the finding form the fix must keep flagging
  agent-world:S40 T7 | path `.claude/skills/step/SKILL.md` | text | named in passing, because SKILL.md's rule is the reference the rebuild is judged against; no edit of T7 is blamed

  The pinned reading fires on any one hit and exempts no fault label (plan, Global Constraints). My own reading of where the fault sits, T2 alone, is a characterization for the owner and not a narrowing of what fired; it is offered as choice (a) in question 2.

- **What the study and the item say the remedy is.** Study §6 lists trigger 2 without a remedy sentence of its own; the item's ruling for agent-world:S39 (quoted in the plan's `### Context`) says agent-world:S50 "returns moved kinds to opus", and the item (quoted in the plan's `### Context`) says "A fired trigger returns the affected kind to `opus` in SKILL.md section 4 with its own dated ruling." The model table in section 4 names no kinds; it routes by the paths of **Files:**. So the remedy has to be worded as a path clause (section 3 below).

### 2.2 What a remedy would move back to `opus`

Among the ten (the ten only; the six past the cut are not evidence, see findings section 1):

Planned kind | tasks of the ten | count
--- | --- | ---
tool | agent-world:S40 T2, T3, T4, T5, T6 | 5
text | agent-world:S40 T1, T7, agent-world:S51 T2 | 3
view | agent-world:S52 T2 | 1
none | agent-world:S40 T8 | 1

A moved task also takes its first review and any fix round to `opus`, because the table sends them to "the task's implementer model". The whole-branch review, the saboteur and branch re-review rows do not change under any option, so the review that caught this finding (an `opus` whole-branch review) is untouched.

**Cost per moved task, method A (study.md §2.3 medians, own dollars, implement plus first review, by brief tercile).** Sonnet small 0.18 + 0.12 = 0.30, mid 0.22 + 0.12 = 0.34, large 0.24 + 0.22 = 0.46; Opus small 0.58 + 0.32 = 0.90, mid 0.63 + 0.35 = 0.98, large 0.85 + 0.39 = 1.24. The difference is about 0.60 a small task, 0.64 a mid one, 0.78 a large one. Terciles of the ten are in findings section 4: the five tool tasks are four mid and one large (T3), the three text tasks are all large. Computed here from those figures: tool 4 x 0.64 + 0.78 = 3.34 dollars, text 3 x 0.78 = 2.34 dollars, view (mid, agent-world:S52 T2) 0.64, none (mid, agent-world:S40 T8) 0.64. These are medians of different populations; study.md §2.3 itself notes the Sonnet tasks were partly the easier ones, so it is an estimate.

**Cost, method B (actual own dollars of the ten against the plan's pinned benchmarks, findings section 4).** Summing findings section 4's own dollars and benchmarks per kind: tool 5.16 benchmark against 2.3534 own (2.81 above), text 3.72 against 1.2037 (2.52 above), view 0.98 against 0.3654 (0.61 above), none 0.98 against 0.3635 (0.62 above). The ten as a whole sit 6.55 below their benchmarks (findings section 4). Method B is not method A at a different size: it compares what these sonnet tasks cost with what the Opus median would have cost; the two give different totals for the same kind set and are not added.

**How much of agent-world:S39's saving each option leaves** (method B, the ten): tool alone gives back 2.81 of the 6.55, leaving 5 of the ten on `sonnet` (agent-world:S40 T1, T7, T8, agent-world:S51 T2, agent-world:S52 T2); text alone gives back 2.52 and leaves 7; tool and text give back 5.32 and leave 2 of the ten (agent-world:S40 T8, agent-world:S52 T2) on `sonnet`, which keeps almost none of agent-world:S39's change.

### 2.3 The case against, with what the ledgers can and cannot show

- **Would an `opus` implementer, given the same plan text, have avoided it?** The ledgers cannot answer: no step ran an `opus` implementer on agent-world:S40 T2's text, so there is no counterfactual. What they show:
  - the plan gave the regex verbatim (agent-world:S40 plan line 494; the branch review's fault line says the implementer followed it), so the defect is in the plan's text, and an implementer that follows the plan on either model reproduces it;
  - the first review of T2 ran on the implementer's model (`sonnet`: `review_model` in agent-world:S40's `measures.csv`, row T2) and approved; its own file held two "No finding." bullets of the shape that later broke the regex, and it did record a different real-ledger defect of the plan's sibling regex (the exit regex), which the implementer had reported (`task-2-review.md`, "Findings", first bullet);
  - the defect was found by the `opus` whole-branch review, in a dogfood run that rebuilt agent-world:S40's own ledger (`branch-review.md`, "What I ran beyond the check"). No option in this proposal changes that row.
- **Base rate.** Study §3 ("Escapes") counts 8 important branch-review findings over the 17 population steps, in a population routed by the old judgment, and says Opus-reviewed tasks were named as well (agent-world:S26 T5, agent-world:S26 T4 to T6); per step that is 8 over 17 in the study's population against 1 over the three deciding steps here (agent-world:S40, agent-world:S51, agent-world:S52). Different step sets, and three steps are too few to separate the two rates. It also says "Nothing here says Sonnet task reviews miss more. With 0 clean cases among 8 important findings, nothing says they do not, either."
- **The fault label.** Study §3 reports that fault labels followed the reviewer's model in the population (Sonnet reviewers blamed the plan, Opus reviewers the work). That split covers the 13 own fix rounds, labelled after first reviews; a branch review is not in that set, so this `input` label from an `opus` branch reviewer neither fits nor breaks it. The pinned reading ignores the label, and the owner may weigh it.
- **Cost of the remedy.** Section 2.2: 0.64 to 0.78 dollars a task by method A.
- **Not weighed.** agent-world:S65 T1 to T3 and the other tasks past the cut (findings section 1) are outside the pinned population and are not used here.

### 2.4 Trigger 1 under the wider reading (only if the owner asks for it)

Under the pinned reading trigger 1 is not fired (0 of 10, findings section 2). Its side count is 2, the threshold: agent-world:S40 T2 (a branch fix wave, fault `input`, the same finding as trigger 2, kind tool) and agent-world:S52 T2 (a second review with no implementer spawn and no code change, kind view). If the owner applies the wider reading, the kinds in question are tool and view; the tool kind is already in section 2.2, and the view kind would move 1 of the ten (agent-world:S52 T2), by method A about 0.64 dollars.

## 3. Proposed wording

Only the `implementer` row of the model table in SKILL.md section 4 changes, and only for the kinds the owner picks. No other row, no paragraph around the table and no other section of SKILL.md changes. Trigger 4 did not fire, so no wording is proposed for it; the paragraphs around the table, including "A task that needs a third fix round moves up a tier for that round", stay as they are.

**Why a path clause and not the word "kind".** The table routes by the paths of **Files:**, so each kind is worded as a path clause that mirrors the `kindOfFiles` regexes. On the ten, each clause selects exactly the tasks of that kind (the last three columns of the section 2.1 output: the `.mjs` clause is true for agent-world:S40 T2 to T6 only, the `.md` clause for agent-world:S40 T1, T7 and agent-world:S51 T2 only, the view clause for agent-world:S52 T2 only). The divergences from `kindOfFiles` include these, and none shows in the ten:
1. `kindOfFiles` takes the dominant kind by changed lines, so one `.mjs` path among `.md` paths would not make a text task a tool task, while the clause moves it.
2. `kindOfFiles` skips every path with a `test/` or `tests/` segment anywhere; the `.mjs` clause excludes only `.claude/tools/tests/`, and the `.md` clause excludes no test path (a `.md` fixture under a tests directory would move a task).
3. `lib/view-*` and `lib/unit-*` `.mjs` files are kind view in `kindOfFiles` and would move under the `.mjs` clause; the view clause as worded does not select them.
4. A `.js` tool file outside `static/` and `backlog-view/` is kind tool in `kindOfFiles` and the `.mjs` clause misses it; `static/` outside `backlog-view/` is kind view and the view clause misses it.

**Before** (the `implementer` row as it stands in `.claude/skills/step/SKILL.md`, section 4, copied from the file):

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, and none in section 5 item 2's saboteur scope; otherwise `opus` | the third fix round |
```

**After.** The clause set is the union of the kinds the owner picks in question 2 (when question 1 is yes) and in question 6 (when question 5 is yes), in the fixed order tool, text, view, so exactly one of these rows applies. Row R1 is question 2 (a), R2 is (b), R4 is (c); R3, R5, R6 and R7 arise only from the wider reading (question 6), or from both questions together. Each row was checked by script to stay one line and to keep all eight strings the existing implementer-row pin lists. Only the clauses between "saboteur scope" and `; otherwise` differ from the before row.

**R1: tool return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, and none ending `.mjs` outside `.claude/tools/tests/`; otherwise `opus` | the third fix round |
```

**R2: text return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, and none ending `.md`; otherwise `opus` | the third fix round |
```

**R3: view return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, and none under `.claude/tools/backlog-view/` or ending `.css`; otherwise `opus` | the third fix round |
```

**R4: tool and text return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, none ending `.mjs` outside `.claude/tools/tests/`, and none ending `.md`; otherwise `opus` | the third fix round |
```

**R5: tool and view return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, none ending `.mjs` outside `.claude/tools/tests/`, and none under `.claude/tools/backlog-view/` or ending `.css`; otherwise `opus` | the third fix round |
```

**R6: text and view return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, none ending `.md`, and none under `.claude/tools/backlog-view/` or ending `.css`; otherwise `opus` | the third fix round |
```

**R7: tool, text and view return to `opus`:**

```text
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none under `crates/` or ending `.rs`, none in section 5 item 2's saboteur scope, none ending `.mjs` outside `.claude/tools/tests/`, none ending `.md`, and none under `.claude/tools/backlog-view/` or ending `.css`; otherwise `opus` | the third fix round |
```

Each row stays one line, so the table still ends at its first blank line and keeps seven rows. The "Moves up when" cell is unchanged.

**Pins in `.claude/tools/tests/step-model-routing-text.test.mjs`.** No existing pin changes: the implementer-row test keeps all eight strings it lists, and every one is in each row above. New pins, added to the test `the implementer row routes by the planned files`, one per clause in the ruled set:
- tool clause: ``none ending `.mjs` outside `.claude/tools/tests/```
- text clause: ``none ending `.md```
- view clause: ``none under `.claude/tools/backlog-view/` or ending `.css```

## 4. Questions for the owner

Each answers yes, no or one letter.

1. **Apply the remedy.** The finding is labelled fault `input` (the plan gave the regex verbatim). Does trigger 2's remedy apply at all (yes / no)? On no, section 5 applies.
2. **Which planned kinds return to `opus`** (answer only if 1 is yes): (a) tool only; (b) text only; (c) tool and text. Choice (a) is the kind of agent-world:S40 T2, where the fault sits; choice (c) is the kinds of all four named tasks and leaves 2 of the ten on `sonnet`.
3. **The wording** for the clause set that questions 2 and 6 select (the row R1 to R7 of section 3 that applies), with the divergences (1) to (4) accepted (yes / no; on no, say the change).
4. **The pins** for that wording, as in section 3 (yes / no).
5. **Trigger 1, wider reading.** Its side count is 2 (agent-world:S40 T2, agent-world:S52 T2), which meets the threshold of 2. Apply the wider reading (any `fix` row in `## Attempts`, branch fix waves and review-only second passes included) instead of the pinned one (yes / no)? On no, trigger 1 stays not fired.
6. **Kinds under the wider reading** (answer only if 5 is yes; the kinds are those of agent-world:S40 T2 and agent-world:S52 T2): (a) tool and view; (b) tool only; (c) view only. A kind already picked in question 2 is not asked twice; the row of section 3 is the union.

Nothing else is asked: triggers 3 and 4 did not fire and no wording is proposed for them.

## 5. If no trigger fired, or the owner declines

Trigger 2 fired, so the step stops at the owner gate. If the owner answers no to question 1 (and no to question 5), SKILL.md section 4 and its pins stay as they are, Task 4 is not run, and agent-world:S50 closes on `s50-findings.md` and this proposal. The orchestrator records the owner's answers under the item's `## Decisions`, as the plan's owner-gate rule says.
