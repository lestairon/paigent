# Study: a logic layer for plans

Date: 2026-11-24. Status: under study. This is an idea being studied, not a decision.

## Question

Should plans gain a "logic layer"? That is a short list of numbered rules with stable ids at the top, each traced to tasks. The owner could read it, and agents would still get precise rules. This study tests one blind prototype on step agent-world:S18 against marks fixed in advance.

## Method

- **Marks first.** M1–M5 were written in `marks.md` (timestamp 2026-11-24T07:49:26Z; file mtime 02:49 local) before any rule existed. They are judged here as written.
- **Blind authoring.** Another agent wrote `layer.md` (mtime 02:52 local). It saw only the agent-world:S18 spec at `a90d76d` (`spec-a90d76d.md`) and the 9 task titles (`task-titles.md`). It never saw the plan body, the ledger, the reviews or the branch review.
- **Findings source.** All review findings of agent-world:S18: task-1..9 reviews, `branch-review.md`, `fix-wave-1-review.md`, and the deferred minors in `progress.md`. Ledger: `.superpowers/sdd/2026-11-24-split-during-planning/`.
- **Mapping test (M3), fixed before mapping.** A finding maps to a rule only if the rule's text addresses the mechanism at fault (for example the two-in-progress exemption, the digest skip, the close-out commit, the strikethrough, the `split` existence check). Test-only, process/report and style findings map to none, because no rule speaks about tests or formatting. Each mapped row also says whether the code deviates from the rule, or the rule shares the gap.
- **Dedupe.** Same file, place and behaviour count once. The branch review's item 7 re-lists six deferred task minors, all repeats: recursion (F5), duplicate orders (F24), symlinks (F8), vNaN (F11), repo-relative (F21), USAGE (F9). Branch-review minor 2 is the same as T9 minor 1 (F23). The two long-line minors (T9 at SKILL.md 2.8, fix wave at section 7) are different lines and count twice. T1 minor 3 holds two separate missing tests and counts twice.
- **Excluded.** Strengths, "cannot verify" notes, the T2 named risk the reviewer ruled "not a finding", the T6 process note.
- **Ledger disagreement.** `progress.md` is not complete. It omits the T4 minor (terse report), lists 3 of T7's 4 clauses and 1 of T8's 2 minors. The review files are used as the source.
- **M2 check.** Mechanical: the trace table's ranges (R1–R4, R5–R8, R11–R21) were expanded and compared with the defined rule ids.

## Measurements

From `measure.md` (fence-aware parse, 2026-11-24):
- Task bodies are 55–77% of each of four recent plans. Header plus Context is 23–45%.
- Exact material (code, inline code, tables, quotes) is 57–78% of task bodies. Why/intent prose is 20–40%.
- The agent-world:S18 plan is 103,912 bytes. Its header up to `### Context` is 15,053 bytes, 65 lines. That header is what the owner reads today.
- The blind layer is 5,008 bytes, 59 lines (`wc -lc`), including its trace table and prior-art line.
- MIA (the owner's other project): 170 of 178 plans have `## Acceptance Criteria`, 1,610 bullets. About 97% carry no id. A strict AC-n id appears in 16 bullets in 2 plans. Only 14 of 178 plans cite a criterion from Modifications or tests, and they cite by position. MIA's planner.md has no criteria-to-tests link.

## Prototype

`layer.md`, verbatim:

~~~~markdown
# S18 split during planning: logic layer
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
- R27 Source `split-parts` reads the proposal via the S17 allowlist (from the step worktree until merged) into `<id>/P<n>` parts (`proposed`) with outline children `<id>/P<n>/<k>` (§6.4; `outline` kind: reading).
- R28 Parts look dashed and muted, `dropped` ones struck through; badges show Depends on, estimate, version on the parent, and `changed` from git history (§6.4).
- R29 A part's pane renders its proposal section (§6.4).
- R30 A part whose Becomes names an existing item is hidden and the item shown (§6.4).
- R31 A step-under-step edge nests a child under its parent, never repeated at criterion level (§6.4).
## F. Invariants
- R32 Items without `split:`/`parent:`, existing plans, existing tests and the S17 agreement test behave exactly as before (§2, §3, §7).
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

**Orphans.** No task without a rule. §8 S9 pilot has no task (by design, after merge). R33 holds through R17 running only on approval (T9).

Prior art (as given): Kiro EARS acceptance criteria and requirement-to-task trace; Spec Kit read-only analyze; MIA one-line headers and checkbox criteria.
~~~~

## Findings mapping

33 distinct findings. Kinds: 17 behaviour, 8 test, 4 process, 4 style. "m" = minor; no critical or important finding exists in agent-world:S18. T = task review, BR = branch review, FW = fix-wave review.

| id | source | kind | finding | rule | note |
|---|---|---|---|---|---|
| F1 | T1 m1 | behaviour | Cycle members count as umbrellas, so two-in-progress is hidden while a parent-cycle exists | R24 (R23) | shares gap: R24 does not say whether a cycle member is an umbrella |
| F2 | T1 m2 | behaviour | Digest skips every cycle member as a busy parent and prints "every step is closed" | R26 | shares gap: a cycle member literally is "an umbrella with open children" |
| F3 | T1 m3a | test | No test for a parent chain that runs into a cycle | none | test-only |
| F4 | T1 m3b | test | No test for umbrella-commit when a child has no commit | none | test-only |
| F5 | T2 m1 | behaviour | dependencyCycles recursion throws on ~20000 chained parts (breaks never-throw) | none | no rule on proposal dependency cycles or never-throw |
| F6 | T2 m2 | behaviour | Duplicate part numbers: changedParts compares the last one only | R6, R28 | shares gap: R6 forbids duplicates; R28 silent on how changed is computed then |
| F7 | T2 m3 | test | Weak /3/ /2/ asserts on the outline-count message | none | test-only; also R9 says outline length is not a validator check, but the plan ruled it is |
| F8 | T3 m1 | behaviour | --split spec path guard is lexical, ignores symlinks | none | no rule on how the spec path is read |
| F9 | T3 m2, BR m7 | style | USAGE / header usage line omits --split | none | documentation string |
| F10 | T4 m1 | process | task-4-report.md is terse (no exit codes) | none | process |
| F11 | T5 m1 | behaviour | "changed since vNaN"/"v0" badge when version missing or 1 | R28 (R10) | shares gap: R28 names the badge, not the no-version case; R10 implies v1 has no previous |
| F12 | T5 m2 | test | Loose node-count assertion (>= 9) | none | test-only |
| F13 | T5 m3 | test | No 3-level chain test, no chain-into-cycle test in the tree | none | test-only |
| F14 | T6 m1 | style | snapshot.mjs:4 comment width | none | style |
| F15 | T6 m2 | test | No-writes test excludes the proposal file | none | test-only |
| F16 | T6 m3 | test | No test for a missing proposal path or v2 without split-v1.md | none | test-only |
| F17 | T7 m1 | process | RED count not recorded | none | process |
| F18 | T7 m2 | process | Optional --dump look skipped | none | process |
| F19 | T7 m3 | test | Page test is source-string only | none | test-only |
| F20 | T7 m4 | behaviour | Page kind check relies on schema kinds being literally "part"/"outline" | none | no rule on kind names (R27 names `outline` only as a reading) |
| F21 | T8 m1 | behaviour | planner.md does not say the Spec path is repo-relative | none | R5 lists the Spec field, not its form |
| F22 | T8 m2 | process | Report's agreement claim incomplete, no fixture run | none | process |
| F23 | T9 m1, BR m2 | behaviour | Close-out commit does not name the parent's file (fixed: b) | R21 | shares gap: "the same commit closes the parent" is the shipped wording |
| F24 | T9 m2 | behaviour | Duplicate child orders allowed and unflagged | R17 | shares gap: "order after the parent" is silent on clashes |
| F25 | T9 m3 | behaviour | Revisions always go to a fresh planner | R12 | code deviates: R12 says "same or fresh" (recorded deviation) |
| F26 | T9 m4 | style | One long line in SKILL.md 2.8 | none | style |
| F27 | T9 m5 | behaviour | Close-out note omits umbrella-commit | none | no rule on which checks the /step text names |
| F28 | BR m1 | behaviour | Close-out closes only the direct parent, not a grandparent (fixed: a) | R21 (R25) | shares gap: "the parent" is singular |
| F29 | BR m3 | behaviour | split: checked with exists, not isFile; a directory passes | R22 | shares gap: "a path that must exist" allows a directory |
| F30 | BR m4 | behaviour | Dropped part's outline tasks stay proposed, not struck (fixed: c) | R28 | shares gap: "dropped ones" ranges over parts only |
| F31 | BR m5 | behaviour | Dropped part keeps a stale "changed" badge for good | R28 | shares gap: silent on dropped parts' badges |
| F32 | BR m6 | behaviour | Refused split: path is still stat-ed for the fingerprint | R27 | consistent: R27 governs reads; a stat is not a read |
| F33 | FW m1 | style | Long line in SKILL.md section 7 (a different line from F26) | none | style |

## Results per mark

**M1 Size: pass, at the edge.** 59 lines, 5,008 bytes, as written (trace and prior art included). The mark is "at most ~60 lines / ~5 KB".

**M2 Trace: pass.** Expanding the ranges, the 9 trace rows cover R1–R33 exactly. No rule is orphaned and no task lacks a rule. The layer itself notes that §8 (the agent-world:S9 pilot) has no task by design.
Caveats that do not change the verdict, but show the trace can pass while wrong:
- R12's "the tree updates live" is view code (T5, T6), but R12 is traced only to T8 and T9 (via R11–R21), both text tasks.
- R28 says the changed badge comes "from git history". The plan ruled a saved copy instead (plan header, "Planner's decision"; progress.md Preflight). R28 traces to T2 and T7 as if they built it.
- R9 says outline length is "not a validator check". The plan ruled the validator checks that the outline has as many entries as the estimate (T2 built it; F7).

**M3 Findings: 12 of 33 map (36%).** Of the 17 behaviour findings, 12 map (71%). All 16 test, process and style findings are unmapped by the test.
Unmapped, by name:
- F3 (test): No test for a parent chain that runs into a cycle
- F4 (test): No test for umbrella-commit when a child has no commit
- F5 (behaviour): dependencyCycles recursion throws on ~20000 chained parts (breaks never-throw)
- F7 (test): Weak /3/ /2/ asserts on the outline-count message
- F8 (behaviour): --split spec path guard is lexical, ignores symlinks
- F9 (style): USAGE / header usage line omits --split
- F10 (process): task-4-report.md is terse (no exit codes)
- F12 (test): Loose node-count assertion (>= 9)
- F13 (test): No 3-level chain test, no chain-into-cycle test in the tree
- F14 (style): snapshot.mjs:4 comment width
- F15 (test): No-writes test excludes the proposal file
- F16 (test): No test for a missing proposal path or v2 without split-v1.md
- F17 (process): RED count not recorded
- F18 (process): Optional --dump look skipped
- F19 (test): Page test is source-string only
- F20 (behaviour): Page kind check relies on schema kinds being literally "part"/"outline"
- F21 (behaviour): planner.md does not say the Spec path is repo-relative
- F22 (process): Report's agreement claim incomplete, no fixture run
- F26 (style): One long line in SKILL.md 2.8
- F27 (behaviour): Close-out note omits umbrella-commit
- F33 (style): Long line in SKILL.md section 7 (a different line from F26)

The 5 unmapped behaviour findings are F5, F8, F20, F21, F27. They are implementation robustness (never-throw, symlinks), a coupling, a text-format detail, and a doc list. A spec-level layer would not be expected to hold them.
Of the 12 mapped, 10 are "rule shares the gap", 1 is "code deviates from the rule" (F25), and 1 is consistent with the rule (F32).
Sensitivity: if test-only findings mapped to the rule whose behaviour goes untested (F3→R23, F4→R21, F12→R27, F13→R31, F16→R27/R28, F19→R28), the count would be 18 of 33. M3 is descriptive, so both numbers are given. So the layer names where the findings sit. It would not have predicted them.

**M4 Exposure: 0 of 3.**
- (a) grandparent close. R21: "When the last open child closes, the same commit closes the parent …". The singular "the parent" is the shipped one-level behaviour. Chain depth can only be inferred by combining R22, R23 and R25. R25 ("one open after all children closed is flagged") is the safety net, `umbrella-open`. It would catch the gap at close-out, after the merge, not at planning. The spec itself allows depth. §2 Non-goals says "a child that is still too big simply gets its own split proposal through the same path". The layer did not carry that sentence over. A rule saying "every ancestor whose children are now all closed" would have shown the gap. The blind layer has no such quantifier.
- (b) parent file in the commit. R21: "the same commit closes the parent". This is almost the shipped SKILL.md parenthetical, which the reviewer said only implies the file. The rule restates the gap. It would not have exposed it.
- (c) dropped outline struck. R28: "Parts look dashed and muted, `dropped` ones struck through". "Ones" ranges over parts. Outline nodes under a dropped part are not addressed, and R27 gives them no status of their own. The spec §6.4 has the same wording: "A part marked `dropped` shows struck through."

All three gaps are already in the spec text (§6.2 "sets the parent `closed`", §6.4 above). The blind layer restated the spec faithfully, so it inherited them. A layer that only restates cannot expose spec gaps. Its quantifiers would have to be made explicit on purpose.

**M5 Owner read: open.** This mark is the owner's. The question to put to them, with both files open:
> Reading `layer.md` (`/tmp/claude-1000/-home-lestairon-projects-agent-world/e86b3b11-8b93-49d0-9b04-b949c3e85871/scratchpad/logic-layer-study/layer.md`) next to the agent-world:S18 plan header up to `### Context` (`docs/superpowers/plans/2026-11-24-split-during-planning.md`), can you follow this?

## Placement: rule ids in the spec or in the plan

This is a finding of the study, not a decision.

**Ids in the spec** (owner-approved; the plan only traces):
- validate-plan: a cross-file check "every spec rule id is traced by a task, and no task cites an unknown id" is possible. There is precedent: `--split` already reads the spec's numbered headings for coverage (R8).
- Backlog view: rule ids can be nodes under the item's criteria, shared by every child plan. R17 gives each child the parent's spec, so spec-owned ids survive a split. Plan-owned ids would not.
- Reviewer: findings keyed by rule id stay stable across tasks, fix waves and children.
- Divergence becomes visible. R28 (git history vs saved copy) and R12 (same or fresh planner vs always fresh) are spec–plan divergences. Today they live only in plan-header rulings and the ledger. With spec ids, each one is a contradiction against a named rule that needs a ruling.
- Cost: the spec must be edited (and re-approved) when a ruling changes a rule.

**Ids in the plan** (the planner's reading):
- validate-plan can only check that the plan is internally consistent (every task cites a rule, every rule has a task). It cannot check the plan against what the owner approved.
- The view's tree gains per-plan nodes that change on every replan and do not carry over to child steps.
- Reviewer findings keyed by id are local to one plan.
- It does hold the planner's readings. 7 of 33 rules in the blind layer are marked "(reading)": R9, R10, R14, R19, R24, R26, R27. R9, a reading, disagrees with the plan's ruling on outline counts. R28, spec text, disagrees with the ruling on the changed badge.

**Which the evidence favours.** The spec, with a slot for readings. Ids belong to the owner-approved spec. The plan traces them and keeps a short "readings and rulings" list, each line naming the rule id it reads or departs from. agent-world:S18's rulings (saved copy, outline count, child orders, digest skip) would fit that list.

**Prior art, as given.** Kiro keeps requirements (EARS criteria) in requirements.md, apart from design and tasks, and tasks trace back to requirements; editing requirements and "Refine" updates the rest. Spec Kit keeps spec.md apart from plan.md and tasks.md, and its read-only "analyze" step reports conflicts, gaps and ambiguities across them. Both keep the rules outside the plan. MIA keeps acceptance criteria inside the plan. There, about 97% have no id, and 14 of 178 plans cite a criterion, by position (`measure.md`). In-plan criteria without stable ids did not become a trace in practice.

## Costs and risks

- **Prose/rule drift.** The rules and the spec prose say the same thing twice. They can disagree. R28 already disagrees with the plan it would sit beside.
- **Over-formalization.** 33 rules for a 9-task step. That is about one screen, at the M1 limit. Larger steps may not fit.
- **Coverage gaming.** M2 passed while the trace was wrong in at least three places. A mechanical "every rule has a task" check rewards citing ids, not building them.
- **Id stability.** Ids are only useful if they survive revisions. Renumbering after an edit breaks every trace, review key and view node. Ids would need to be append-only (retire, never reuse).
- **False comfort.** The layer restated the spec, gaps included (M4 0/3). It is a reading aid and a trace key. It is not a defect finder unless quantifiers are made explicit.

## Proposed next step

Kept apart from the agent-world:S9 pilot, which has its own "can I track this?" mark.

1. Put M5 to the owner first. If the owner cannot follow the layer, stop here.
2. Test one specific claim: an explicit-quantifier pass finds spec gaps at planning time. For each rule, the pass names its set: every ancestor or one parent, every node under a part or the part only, members of a cycle or not.
3. Run it blind on a different closed step's spec, one with a ledger of review findings. Fix the marks beforehand, with a timestamp: how many fixed-before-merge findings the pass exposes, and how many false alarms it raises.
4. Keep the placement open until then. If the pass earns its cost, try spec-owned ids, with a plan-side readings list, on one step.

## M5 result (owner, 2026-11-24)

The owner can follow the layer, but finds it too text-heavy and compacted. They want it visual, rendered inside the backlog web UI. Next (still under study): a throwaway mock of the layer inside the view's look.

## Mock and owner feedback (2026-11-24, after M5)

A throwaway mock rendered this layer inside the backlog view's look (tree and pane, dark monospace). It had five views: a tree with collapsed groups and short rule names; a rule pane with labelled clauses (When / Must / Never / Unless) and the original sentence underneath; a flow diagram of the split lifecycle with rule ids pinned on its stages and an "always holds" band; a trace grid of tasks against groups, with each rule's tasks and mapped review findings; and an "As written" view. The mock file was lost when the session scratchpad was cleared; its content is described here.

Owner (2026-11-24): "Looks amazing." No need to pick one view: they complement each other. Drop "As written", because each rule's pane already shows the original sentence.

Format fields the mock needed, which the layer file did not carry (proposed, under study): a short name per rule; When/Must/Never keywords per rule; a source tag per clause; a lifecycle stage per rule (for the flow); a one-line summary per group; rule ids written out in the trace.

Proposed placement (under study): rule ids and these fields live in the spec, which the owner approves; the plan traces tasks to rule ids and lists the planner's own readings; reviewers tag findings with rule ids; the backlog view renders the tree and pane, the flow and the trace. Not built.
