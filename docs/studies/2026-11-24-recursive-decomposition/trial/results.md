# Trial results: overviews on agent-world:S18 (judge)

Date: 2026-11-24. Design: study.md §5; the marks were fixed before any data. Judge: one agent, offline, read-only. Step: agent-world:S18 (split during planning), range 8ba330a..9b03090.

## M1 coverage: 2.5 of 10 (bar 7): not met

Rule: each answer is judged on the reference's "Key facts" (answers-full.md). Correct = 1, partial = 0.5 (some key facts but not all), missing or wrong = 0.

| Q | Score | Note |
|---|---|---|
| 1 | partial | Gets "proposal, validated, shown in the view" and pipeline only (inferred from file lists). Misses approval → child steps → parent closes with its last child. |
| 2 | missing | Child ids, order +1/+2, clash handling and the parent's commit: none of these is in the summaries. |
| 3 | missing | Has one peripheral fact that is right (an unknown-part entry still counts as a claim). Misses that Coverage is authoritative, that Covers must equal it, the exactly-once rule over leaf sections, and the rule names. |
| 4 | correct | Nesting, error badges, part and outline nodes, hidden parts. |
| 5 | missing | T9's "Did" line names the edits ("resume") but not how resume works (worktree + `split:` + `status: planned`). |
| 6 | missing | Rule names only. Neither the "equals any child's commit" requirement nor the git-order reason is there. |
| 7 | missing | The fix wave has no summary at all (see "Run gap" below). |
| 8 | partial | Lists task-level open items. Misses the nine carried deferred minors, "nothing unsafe", the additive and allowlist evidence, and the agent-world:S9 pilot. |
| 9 | partial | Says the planner handles revisions. Misses "a fresh spawn, always" and why (no SendMessage). |
| 10 | missing | agent-world:S9 and the spec §8 marks are not named. |

Close calls: Q1 (correct would give 3.0) and Q3. The total is 2.5–3.0 either way. **Wrong answers: 0.** The answerer said "not in the summaries" instead of guessing.

## M2 overview errors: 2, both in Unsafe/open lines; 0 factual contradictions elsewhere

Strict factual contradictions, checked against the ledger and the git diff: **0**. Checked against the diff: T1 `busyParents`; T2 parse shape (`versionRaw`, `becomes` pending/dropped/bad); T3 the `..`/absolute guard and the unchanged USAGE; T4 the schema statuses, icons and colours, and `view-schema.mjs` requiring an edge child; T5 the `changed since v${version - 1}` text, unguarded; T6 `LABELS.proposal`, `partPane`, and the proposal plus previous copy added to the fingerprint sources; T7 the classes and badge colours; T8 the split rule, the seven labels and the `plan_path`/`task_count` line; T9 the frontmatter left unchanged; per-task file counts (22) and the nine commits, from `git diff --stat` and `git log`. Test counts, RED/GREEN figures and "pinned values unchanged" were checked against the reports and the reviews' own runs, not re-run. Three behavioural claims also rest on reports only, not on the diff: T1 cycle-walk termination; T1 cycle members entering the children map; T5 chain-into-cycle nesting. The T5 review reasoned this last one through but did not test it.

**Unsafe or open (reported apart):**
1. **T5 "Nested children are not re-sorted with criterion children"**, filed under Unsafe or open. The literal fact is true. The ledger contradicts calling it a defect: task-5-report says "as specified", and task-5-review lists the ordering under **Strengths** as matching the brief. The qualifier was lost in compression. This is the same line that M5 counts as a loss.
2. **Roll-up "T2 interpretive choices unconfirmed"** is stale. task-2-review says "Spec compliant", approves the task, and endorses the unknown-part-as-claim choice in its Strengths. It does not mention the numeric coverage line. A writer limited to the self-report could not have known this. A block written when the implementer exits goes stale once review lands. In the assembled view, the review must therefore override the block.

Both count as errors. Under §5 this triggers "the reviewer's check of the overview becomes mandatory before the next implementer starts".

**A pattern:** by-design items were filed as open: the T5 re-sort and the T6 routes header comment. T9 "progress.md left uncommitted" is a weaker third case, since the summary itself said "by design". The summaries-only answerer carried all three into its Q8 list of open items. So the framing error reaches the human view as well as agents.

## M3 cost: about 0.17% of the step

- Task blocks plus roll-up come to 7,944 characters (counted by the judge, from "### Task 1" to "## Size"), about 1,990 tokens.
- The roll-up alone is 957 characters, about 240 tokens.
- agent-world:S18's recorded spend is 1,158,565 tokens (the sum of the progress.md cost table).
- Shares: about 0.17% for everything, 0.02% for the roll-up. The cost is negligible.

## M4 owner: pending

This mark needs the owner. It is not judged here.

## M5 agent quality: a loss, so revision 3 stops as written

m5.md reports these results:
- Task 5: no loss, negligible gain.
- Task 6: one useful hazard (vNaN) and two clarifying facts, plus **one misleading line from the summaries** (the T5 re-sort, above). Under §5 that is a loss, and so a stop for revision 3 as written.
- Proposed fix: a writer rule that "Unsafe or open" holds only what the implementer believes is wrong or unverified, never a restatement of the spec. Re-check it on another step before lifting the stop.

The file's own caveats:
- **Not blind.** One brief was the other plus a headed section, the sizes differed, and the reviewer built both.
- Sample: two tasks, one reviewer.
- Review leak: the directive wording of the vNaN item matches the review and progress.md, which the writer saw, so part of the gain may not survive a true self-report writer.

## What the summaries missed, by source

Each miss is tagged with the source the reference answer itself cites:
- **Owner rulings and item Decisions:** Q2 (order +1, clash left), Q3 (Coverage is the one list), Q5 (the "split under review" ruling), Q6 why (git order), Q9 why (no SendMessage). This is the largest group.
- **Review findings, progress.md carried minors and the fix wave:** Q7 and Q8.
- **Spec §8 (the item's Open questions only point to it) and SKILL.md text:** Q10, plus Q2's "next free S id" (SKILL.md §2.10).
- **Behaviour of text-only tasks:** T9's "Did" line lists edit names, not what the skill now does. This hurt Q2 and Q5.
- **Run gap:** fix wave 1 had an implementer and a report but no summary. Part of the Q7 miss (and the Q2 walk-up) is a gap in how the trial was run, not a limit of the format. Even with a fix-wave block, the *why* lives in the branch-review minors.

Estimate (not measured): summaries plus item Decisions, review and branch-review minors, progress.md's carried list and Open questions would likely cover about 7.5–9 of the 10. Q10 needs spec section pointers as well. Summaries alone cover a quarter.

## Implication for approach C (implementer summary block + assembled view)

- **Summaries alone cannot feed the human view.** M1 is 2.5/10. The view must be assembled from: the implementer blocks; the item's Decisions; the review findings, including the branch review and carried minors, which override a block's Unsafe/open line; Open questions; and pointers to the spec sections the step defers to.
- **The blocks are cheap** (M3 about 0.2%) and contain no false facts (M2 0 strict). What fails is framing, not accuracy.
- **Do not build revision 3 as written** (M5 stop; M2 framing errors in "unsafe" lines). Before building:
  1. Add the writer rule for "Unsafe or open".
  2. Require a "Did" line for text tasks to state the behaviour, not the edit names.
  3. Have fix waves write a block too.
  4. Make the reviewer's check of the block mandatory before the next implementer reads it.
- Re-trial on another step, with a blind M5 design if one can be found, before lifting the stop.
