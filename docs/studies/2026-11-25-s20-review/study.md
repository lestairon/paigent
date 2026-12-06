# agent-world:S20 against all the studies: built and still to build

Date: 2026-11-25. Status: under study. Nothing here is decided.

## Answer

1. Of 57 merged findings, about 14 are built, 17 are planned in agent-world:S26-agent-world:S31, 10 are deferred, declined or rejected with reasons that still hold, and about 16 are not in agent-world:S20 at all.
2. The largest measured levers are not in agent-world:S20: the orchestrator's wait-only turns (2.81M per step, measured), a task review's approved found: gap (2.2M gross rework in agent-world:S25), and resume printing (about 1.9M, est.).
3. agent-world:S21-agent-world:S25 delivered their text and tools. Gaps: the orchestrator, the largest reader, is not measured; summary errors are not measured although revision 3 is live; the branch-review prompt lacks the new fields (agent-world:S24-D4); 79 of 100 deferred records touch `unknown`.
4. Remaining children: agent-world:S27 keep (integrity before agent-world:S9's paid run). agent-world:S26 keep, but hold until agent-world:S9's regenerated split names a pair. agent-world:S28 change (a note from implementer N replaces the preparer). agent-world:S29-agent-world:S31 keep for readability and traceability; agent-world:S9 needs none of them.
5. Recommended next: one small new step (orchestrator measures, spawn-and-wait helper, found: counts as a finding, summary-error field), then agent-world:S27.
6. Owner question that decides the order: does agent-world:S9 wait for all of agent-world:S20, or only for agent-world:S26 and agent-world:S27?

## A. Inventory: every finding that should change the pipeline

Sources: CH cache-health, CB command-batching, LL logic-layer, RD recursive-decomposition (study §4 revision numbers, adapt.md, trial/results.md), SL speculation-and-lanes, RW repeated-work, CR context-reuse/study.md, RO returns-and-orchestrator.md (its "Orchestrator check" section wins).
"Built" names a file on main that shows it. Checked 2026-11-25 against main at 2c312cf.

| id | Finding or proposal | Source | Status against agent-world:S20 |
|---|---|---|---|
| A1 | Big command output stays out of context; return preview or a summary | CH 1 | Built before agent-world:S20 (agent-world:S19): "Big output stays out" in .claude/agents/*.md |
| A2 | No idle past the 5-minute cache: `.timeout(200000)`, EXIT= marker, Poll | CH 2 | Built (agent-world:S19): "No idle past the cache" in implementer.md, reviewer.md |
| A3 | Do not resume a cold subagent; spawn fresh with a brief | CH 3 | Built: SKILL.md §4 (about line 195) |
| A4 | Owner: /clear or new session before an idle hour; idle compaction | CH 4 | Not in agent-world:S20 as work; §12 "later, once timing confirmed". Owner habit |
| A5 | Keep the stable prefix stable | CH 5 | §12 "already met". New evidence: agent-world:S25 shows 31 prefix-changed re-writes (76k) against 2 to 5 in agent-world:S22-agent-world:S24 (step-measures, my run). Cause unknown; worth one look, not a reopen |
| A6 | 1-hour subagent cache | CH | Rejected (§12, measured net loss). Nothing reopens it |
| A7 | Batch reads in one script, Promise.allSettled | CB 1 | Built (agent-world:S19): "Batch reads" in all four agent files |
| A8 | Search via fff/Grep tools; check every inner result for a refusal | CB 2 | Built in planner.md "Fail loudly"; same idea in the others (not checked line by line) |
| A9 | /fewer-permission-prompts for read-only commands | CB 3 | Not in agent-world:S20. .claude/settings.json allows 8 rules; whether the skill was ever run is unknown |
| A10 | Queue owner prompts between tasks | CB 4 | Declined by the owner (§12) |
| A11 | Correct autoMode.environment (global text names another repo) | CB 5 | Planned, agent-world:S27 §9.1 (owner check) |
| A12 | Search gate reads only the first token | CB 2, 5 | Planned, agent-world:S27 §9.2 (proposed diff) |
| A13 | Hook: no cargo in a live run's worktree | CB 5 | Planned, agent-world:S27 §9.3. Not built: settings.json has only paid-run-gate |
| A14 | Hooks that enforce the batching rules; sandbox auto-allow | CB | Deferred (§12). Actions per turn rose (implementer 2.4 to 6.2, agent-world:S24 to agent-world:S25), so the rules are followed; stays deferred |
| A15 | Step measures tool (actions/turn, re-writes, "0 logged") | CB, CH, §10 | Built: .claude/tools/step-measures.mjs (agent-world:S23). Measures subagent transcripts only |
| A16 | Rule ids in the spec; plan keeps a trace and a readings list | LL | Planned, agent-world:S29 §6 |
| A17 | Reviewers tag findings with a rule id | LL | Planned, agent-world:S29 §6.5 |
| A18 | Rules pane: tree, rule pane, flow, trace (owner: "looks amazing") | LL mock | Planned, agent-world:S30 §7.3 |
| A19 | Explicit-quantifier pass, blind test | LL | Deferred (§12); §6.2 makes quantifiers an authoring rule in agent-world:S29 |
| A20 | Rule ids in the plan | LL | Dropped (§4) |
| A21 | Failing hard check always blocks; findings tagged hard/soft | RD rev 2 | Built (agent-world:S24): reviewer.md full_check line overrides approval; check: tags. Gap: the branch-review prompt lacks full_check/fault/summary (agent-world:S24-D4, open) |
| A22 | Implementer five-line summary, writer rules for open:/did:, reviewer gate before siblings read it | RD rev 3, trial | Built (agent-world:S24): implementer.md, reviewer.md, SKILL.md §4. Its acceptance re-run (§10.1) is planned in agent-world:S31. So revision 3 is live before the re-trial the study asked for |
| A23 | Record attempts, fault source, fix rounds per task | RD rev 4 | Built (agent-world:S22, agent-world:S24): ## Attempts rows; step-measures prints them (agent-world:S25: 12 rows) |
| A24 | Record summary errors and summary cost | RD rev 4, §10.1 | Not built and owned by no child: step-measures.mjs:174 prints a fixed "not recorded yet ... (P4)" line although P4 (agent-world:S24) is closed |
| A25 | Unit pane for step, part, task | RD rev 5 | Planned, agent-world:S31 §7.2 |
| A26 | Summary contradicts a later brief: planner amends it | RD rev 6 | Planned inside agent-world:S28 §8.3, though it needs no preparer |
| A27 | At the fix-round cap: re-specify or split, not only stop | RD rev 7, ADaPT | Built (agent-world:S24): SKILL.md §4 cap fallback; Attempts kinds re-specify/split |
| A28 | Catch-up reviewer gets the other lane's summary | RD rev 8 | Planned, agent-world:S26 §8.7 |
| A29 | Failure checklist in reviewer briefs | RD rev 9 | Deferred (§12), from ## Attempts later |
| A30 | Named bindings and part summaries for split children | RD rev 10 | Deferred until agent-world:S9's pilot marks (§11, §12) |
| A31 | Depth limit on re-splitting; OR plans for known unknowns | ADaPT | Not in agent-world:S20. Low value (rare path) |
| A32 | Read-only preparer for task N+1 | SL | Planned, agent-world:S28 §8.2 |
| A33 | Edit speculation, tooling-only speculation | SL | Deferred (§12) until first-pass clean is about 0.8. agent-world:S25: 5 of 8 (0.63). Does not reopen |
| A34 | One lane pair pilot on agent-world:S9 (P1 ∥ P2), catch-up merge, economy lane first | SL | Planned, agent-world:S26 §8.4-8.8. agent-world:S9 has only a v1 split on its branch (b9936f4); the owner will regenerate it after agent-world:S20 |
| A35 | Persona headroom (4 chars) | SL | Answered by the owner: a named cap rise is normal (§8.6) |
| A36 | Measure two concurrent cargo checks; build lock if needed | SL | Planned, agent-world:S26 §8.5 |
| A37 | Index regenerated on main only (option B) | SL | Owner's (§12); changes a CLAUDE.md rule |
| A38 | Run each child /step from a fresh orchestrator session | RW A | Not in agent-world:S20. Partly contradicted: agent-world:S25's session started at 36k and still read 12.9M (CR A1). Necessary, not sufficient |
| A39 | Context pack per child step for planners | RW B | Not in agent-world:S20. Planners are 1.4M-6.0M; agent-world:S25's planner 41 turns, first write at call 165 of 181 |
| A40 | Planner validates once, after a full draft | RW C | Not in agent-world:S20, and its premise is wrong: the planner has no shell ("You have no `$`", planner.md), so its 14 validate-plan mentions in agent-world:S25 are reads of the validator, not reruns. The real cost is reading tool code (see A44) |
| A41 | Brief carries only the Context lines a task names (whole Context loses) | RW D, CR 8 | Not in agent-world:S20. CR 8 supersedes RW D |
| A42 | Narrower per-task reviews | RW E | Not in agent-world:S20. Hold until measured; agent-world:S25 task reviews did catch things |
| A43 | A task review's found: gap in its own deliverable is a finding; branch review gets the task found:/open: lines | CR 2 | Not in agent-world:S20. agent-world:S25 T8's review wrote the agent-world:S13 gap as found:, approved, and the branch review re-found it: 2.2M gross rework (task-8-review.md:41,45) |
| A44 | Index .claude/tools in the code graph | CR 5 | Not in agent-world:S20. Verified: the graph has no node for ledgerMeasures |
| A45 | Implementer N writes a "for N+1" note | CR 9 | Not in agent-world:S20. An alternative to agent-world:S28's preparer |
| A46 | handoff.md: reviewed found:/open: plus facts with re-check commands | CR 7 | Not in agent-world:S20. 0 to 0.5M net; quality more than tokens |
| A47 | Review package: script runs the plan's named commands | CR 6 | Not in agent-world:S20 |
| A48 | Short returns (status line and path) | CR 1 | Superseded (RO check): returns are already short; about 0.3M. Only "by outcome" (shape iii), later |
| A49 | Orchestrator measures: wait-only turns, return and printed tokens, advisor calls with context, context at close, unattributed growth | RO rec 1, E | Not in agent-world:S20. step-measures reads subagent transcripts only |
| A50 | Spawn-and-wait helper | RO rec 2 | Not in agent-world:S20. 14 wait-only turns, 2.81M (measured, confirmed in the check) |
| A51 | Resume digest; print hygiene (no whole memory files, reports, diffs) | RO rec 3, CR 3 | Not in agent-world:S20. About 31k printed at resume, about 1.9M (est.) |
| A52 | Ledger bookkeeping and brief-building scripts | RO rec 4 | Not in agent-world:S20 |
| A53 | Sonnet orchestrator; rulings and fix briefs go to a fresh Opus spawn | RO rec 6, check | Not in agent-world:S20. One wrong ruling in agent-world:S25 (Sonnet), caught by advisor and owner |
| A54 | Advisor at small context, before planner spawn and rulings | RO rec 7, CR 4 | Not in agent-world:S20. Check: advisor calls lead in price (about $4.7 against $2.8 for the orchestrator itself). A memory rule governs advisor use |
| A55 | Saboteur writes a report file | RO q4 | Not in agent-world:S20 |
| A56 | Shorten the global fff hook's refusal (about 6k tokens printed) | RO q2 | Not in agent-world:S20. Same file as agent-world:S27 §9.2 |
| A57 | RAG or Hindsight; read ledger as a saver; fork for task agents; warm implementer per step | CR, RW | Rejected by the studies |

## B. Built parts agent-world:S21-agent-world:S25

Reviewer and implementer turns per agent are from `step-measures.mjs --match` run by me on each ledger (numbers only). Spend is from the repeated-work and context-reuse studies.

| Step | Expected by the studies | Delivered (on main) | Costs or regressions | Revise |
|---|---|---|---|---|
| agent-world:S21 order as position | children numbered by position (owner, §5.10) | positions 1-11, 447 tool tests; no findings | none seen; orchestrator 6.8M (42 turns) | no |
| agent-world:S22 ledger blocks | Attempts, History, ladders the view can read | lib/view-ledger.mjs, unit-ladder.mjs; the tree shows rungs | one branch fix wave; orchestrator 10.2M (46 turns), the largest of agent-world:S21-agent-world:S24 | no |
| agent-world:S23 step measures | §10.1 numbers in every step; "0 logged" settled | step-measures.mjs; "0 logged" answered (433 scripts) | reads subagent transcripts only, so the orchestrator (6M-13M per step) is invisible; pools actions/turn across types (agent-world:S23-D1); prints a fixed "not recorded yet: summary errors ... (P4)" although P4 is closed (A24); 19 open minors | yes: add orchestrator fields and summary errors |
| agent-world:S24 unit in agent text | revisions 2, 3, 4, 7 with the trial's writer rules | reviewer.md output contract (full_check, fault, summary, open:); implementer summary; cap fallback in SKILL.md §4 | reviewer turns/agent 4.5, 4.8, 3.4 (agent-world:S22-agent-world:S24) then 9.1 in agent-world:S25; implementers 8.0 to 11.2; actions/turn about doubled. Confounded by agent-world:S25's tasks (T7 dry run re-run 5 times, T8 read 22 ledgers) and fix rounds; the context-reuse study also cannot separate them | yes: agent-world:S24-D4 (branch-review prompt lacks full_check/fault/summary while the gate exists) |
| agent-world:S25 deferred records | findings become records with a view (§5.12) | deferred-records, deferred-match, plan-deferred, back-fill; 100 records | 19.9M subagent reads + 13.5M orchestrator window; planner 6.0M (41 turns, first write at call 165 of 181); T8's review saw the agent-world:S13 gap as found:, approved, and the branch review re-found it (2.2M gross); one Sonnet ruling narrowed by the advisor | yes: 79 of 100 records touch `unknown` (task-8-review.md:82), so path matching rarely fires; many records are trivial (blank lines) and no rule dismisses them |

Three points across the built parts:
- **Revision 3 is live without its safeguard.** The trial stopped revision 3 (M5 loss). §10.1 replaced that stop with an in-build acceptance re-run and summary-error counts. The re-run sits in agent-world:S31, the last child, and summary errors are not recorded (A24). The failure it was stopped for is unmeasured.
- **Readability.** The owner said yes to "could you follow this step from its unit pane?" (847a308). §7.2's assembled pane is agent-world:S31 and not built. What the owner saw was agent-world:S17's file pane rendering the ledger and summaries, plus agent-world:S22's rungs. The yes is a baseline for summaries, not for §7.2.
- **Measures exist only for agent-world:S25.** agent-world:S21-agent-world:S24 have no Measures block; my runs above are the only comparison. One step per condition cannot separate text from task.

## C. Remaining children agent-world:S26-agent-world:S31

Axes: tokens (T), speed (S), quality (Q), history (H), readability (R). Gains are estimates unless marked.

| Child | Aim, and does it still matter | T | S | Q | H | R | Verdict | Confidence, basis |
|---|---|---|---|---|---|---|---|---|
| agent-world:S26 lanes (§8.4-8.9) | agent-world:S9 wall clock: critical path 62 tasks to 39-47 (SL, est.). Matters only once agent-world:S9's split is regenerated and a pair is named | worse: catch-up review per lane; two sessions burn the allowance twice as fast | better for agent-world:S9 only | guarded (one economy lane, catch-up checks) | History line per catch-up | worse until the pane shows two lanes | **keep, reorder last, hold** until agent-world:S9's new split names an eligible pair; ask the owner whether lanes are wanted under a token limit | medium; SL estimates, owner limit |
| agent-world:S27 settings and hooks (§9) | integrity: the cargo hook guards agent-world:S9's paid-run part; auto-mode text and search gate are correctness | about 0; better if it also shortens the fff refusal (about 6k tokens printed into one orchestrator, RO) | neutral | better (rule enforced, not just written) | evidence lines | neutral | **keep, move before agent-world:S9**; add A56 (refusal text, same hook as §9.2) and A44 (.claude is an excluded subtree in the graph, checked) | high; spec §9, check_index_coverage |
| agent-world:S28 read ahead (§8.1-8.3) | task-loop wall clock. The loop is about 26% of agent-world:S18's step (planner 74%), so about 5% of a step (SL) | worse (est.): a new spawn per task, and N+1 still loads what it needs into its own context | small | neutral; agent-world:S25 first-pass clean 5/8, so notes go stale often | prep column | neutral | **change**: replace the preparer with implementer N's "for N+1" note (A45, est. 0.1-0.4M saved), keep revision 6's brief amendment (A26, needs no preparer). §8.2's premise "/step lacks SendMessage" is a choice of allowed-tools, not a limit | medium; SL M2, CR 9, my agent-world:S25 count |
| agent-world:S29 rules (§6) | traceability of spec rules; makes spec-plan divergence a named ruling. agent-world:S9's spec has no rules, so agent-world:S9 gets nothing | slightly worse: rules blocks, trace, rule: tags | neutral | better for future specs; the layer found 0 of 3 spec gaps (LL M4), so not a defect finder | rulings keyed by id | better | **keep, after the token work**; 9 tasks, the largest left | medium; LL study |
| agent-world:S30 sources, rules pane (§7.1, §7.3) | readability of rules (owner: "looks amazing") | build only; view runs locally | neutral | neutral | neutral | better | **split**: move the `unit-record` source (§7.1) into agent-world:S31 so the unit pane does not wait for rules; keep the rules pane after agent-world:S29 | medium; split plan dependencies P11 on P10 |
| agent-world:S31 unit pane, deferred view (§7.2, §7.4, §7.5) | readability, and the acceptance re-run that guards live revision 3 | neutral | owner reads faster | better: the re-run is the only check on summaries | fix rounds folded in | better (owner said summaries helped) | **reorder earlier** (after the new step and agent-world:S27), take `unit-record` from agent-world:S30; add deferred triage (dismiss trivial, infer touches) since 79 of 100 records cannot match | medium |

The earlier claim, tested: agent-world:S26 and agent-world:S27 do not reduce re-reading (true: agent-world:S26 adds catch-up reads; agent-world:S27 does nothing for reading unless A44 is added). agent-world:S28 may add tokens (likely true, estimated, not measured). Neither is a reason to drop agent-world:S26 or agent-world:S27: their aims are wall clock and integrity.

## D. Candidate new work not in agent-world:S20

"Delays agent-world:S9" applies if it goes inside agent-world:S20 and the owner's decision means agent-world:S9 waits for all of agent-world:S20 (F, question 1).

| id | Work | From | Where | Depends on | Size | Conflicts with |
|---|---|---|---|---|---|---|
| D1 | Orchestrator measures: wait-only turns, return and printed tokens, advisor calls with context, context at close, unattributed growth; per-type actions/turn (agent-world:S23-D1); summary errors and cost (A24) | A49, A24 | new small step, first | step-measures.mjs | S | none; keeps "measurement inside the build" |
| D2 | Spawn-and-wait helper: spawn, wait on the agent's marker, print one line; handle both report shapes (hand-back plus notification) | A50 | same step | D1 to measure it | S-M | script time limit (RO q1, may not apply) |
| D3 | A task review's found: gap in its own deliverable is a finding; the branch review gets every task's found:/open: lines | A43 | same step | none | S: reviewer.md, SKILL.md §4.2, §5 | §5.5 wording; agent-world:S29's finding tags (compatible) |
| D4 | Branch-review prompt gains full_check, fault, summary | agent-world:S24-D4 | same step | none | S | none |
| D5 | Resume digest and print hygiene (no whole memory files, reports, diffs, templates) | A51 | same step or agent-world:S27 | none | S | none |
| D6 | Ledger bookkeeping and brief-building scripts; brief carries only the Context lines a task names | A52, A41 | later step | D1 | M | spec §13 leaves wording to the builder |
| D7 | Planner context pack per child, and the validator's check list in its brief | A39, A40 | with agent-world:S28's change | none | M | risk: a missed spec line outside the pack |
| D8 | Note for N+1 from implementer N | A45 | replaces agent-world:S28's preparer | agent-world:S24 summary | S | §8.2 as written |
| D9 | Index .claude/tools in the code graph | A44 | agent-world:S27 or a config change | none | S | none |
| D10 | Saboteur writes a report file | A55 | with D2 | none | S | none |
| D11 | Deferred triage: dismiss trivial records, infer touches from the finding text | B, agent-world:S25 | agent-world:S31 | agent-world:S25 | S | owner: grouping by meaning is "later" (§12) |
| D12 | Sonnet orchestrator, rulings and fix briefs to a fresh Opus spawn given paths; advisor at small context | A53, A54 | outside agent-world:S20, owner's call | D6 | S text, M with scripts | memory rule "advisor before complex prompts" |
| D13 | Each child /step from a fresh session | A38 | one CLAUDE.md line, outside agent-world:S20 | none | trivial | none; not sufficient alone (agent-world:S25 fresh still 12.9M) |
| D14 | PostToolUse read log for measurement | CR | agent-world:S27 | D1 | S | none |

## E. Recommended order for everything left

| # | Step | Content | Expected gain, basis | Risk to other axes | Measured by; reverse when |
|---|---|---|---|---|---|
| 1 | New small step (outside agent-world:S20, or a new child if the owner prefers) | D1, D2, D3, D4, D5 | wait turns up to 2.8M/step (measured); found: rework 2.2M gross when it occurs (measured); hygiene 1.5-2.5M (est.) | helper could lose a report (H): test both shapes; D3 adds fix rounds earlier (T up, Q up) | new D1 fields; reverse D2 if wait-only turns do not fall after 2 steps; D3 if task-level fix rounds rise with no fall in branch fix waves |
| 2 | agent-world:S27, plus D9, D14 and the fff refusal text | §9 | integrity (cargo hook); tool-code reads 0.6-1.0M (est., CR 5) | false denies (S): hook returns ask, not deny, on bad markers | hook tests; reverse on a false deny |
| 3 | agent-world:S31, with agent-world:S30's unit-record source and D11 | §7.2, 7.4, 7.5, acceptance re-run | readability (owner yes, measured once); guards revision 3 | build tokens only | 10.1 re-run: 7 of 10, no misleading open/safe; failing hides the summary row |
| 4 | agent-world:S28 changed | D8, revision 6, D7 | 0.1-0.4M (est.) plus planner 0.1-0.5M (est.) | stale note (Q): reviewer checks it, a fix round marks it stale | prep column, planner turns; reverse if stale above half |
| 5 | agent-world:S29, then the rest of agent-world:S30 | §6, §7.3 | traceability (unknown gain) | adds plan and review tokens | share of findings with a rule id, untraced rules; reverse if rulings do not fall |
| 6 | agent-world:S26 | §8.4-8.9 | agent-world:S9 wall clock, 62 to 39-47 tasks (est.) | tokens per hour double; economy merges | 10.1 lanes marks; owner "can I track two lanes?" |
| — | D6, then D12 | scripts, then a guarded Sonnet orchestrator | about half the orchestrator's price (est.), minus guard calls | ruling quality (Q) | any unreviewed wrong ruling reaching a commit |

If only one more step: step 1 (it measures the largest reader and cuts its biggest measured cost).
If two: step 1, then agent-world:S27 (integrity before agent-world:S9's paid run). If the owner ranks integrity first, swap them.

## F. Conflicts, open questions, not verified

Conflicts:
- Repeated-work A (a fresh session holds an orchestrator to 1M-3M) against context-reuse A1 (agent-world:S25's fresh session still read 12.9M). The later study wins: necessary, not sufficient.
- Context-reuse proposal 1 (2.5M) against the RO check (about 0.3M; returns already short). The check wins.
- Repeated-work C assumes the planner reruns the validator; it has no shell.
- The trial's M5 stop on revision 3 against spec §10.1, which moved the check into agent-world:S31, last. Revision 3 runs unchecked meanwhile.
- Spec §8.2 "/step lacks SendMessage" against context-reuse C: the tool exists; only allowed-tools omits it.
- Spec §12 "stable prefix already met" against agent-world:S25's 31 prefix-changed re-writes (my step-measures run).
- Spec §11's order (10, 5, 8.4-8.8, 9, 8.1-8.3, 6, 7) against E here, which puts measures and agent-world:S27 first and lanes last.
- Owner decision "agent-world:S20 first, then regenerate agent-world:S9's split" against adding work to agent-world:S20: every addition delays agent-world:S9.
- Owner memory "Fable planners (standing)" against SKILL.md §4 ("opus: the planner"; "never fable unless the owner asks") and the studies' record of opus planners.
- Owner memory "advisor before complex prompts" against RO's check: advisor calls cost more than the Sonnet orchestrator itself (about $4.7 against $2.8, est.).

Open questions for the owner:
1. Does agent-world:S9 wait for all of agent-world:S20, or only for agent-world:S26 and agent-world:S27?
2. Are lanes wanted while tokens are the limit? They buy clock with allowance.
3. Rulings: advisor, a fresh Opus ruling spawn, or you?
4. Should planners be Fable, as the memory says, or opus, as SKILL.md says?
5. May trivial deferred records be dismissed by rule?
6. RO's open questions stand: the script wait limit, shortening the fff refusal, a saboteur report file, a session boundary after the branch review.

Not read or not verified:
- Papers, trial files other than results.md, logic-layer layer.md and measure.md, the agent-world:S9 split v1 text, spec §5-7 beyond the split's outlines.
- Per-task reviewer turns T1-T3 against T4-T8 in agent-world:S25 (the one natural experiment for agent-world:S24's text); the cause of the prefix-changed re-writes; whether /fewer-permission-prompts was ever run.
- Study figures are cited as the studies' except wait turns (confirmed by the RO check) and turns per agent (my runs). Savings in E are estimates unless marked measured.

## Session check, 2026-11-25

- Open question 4 is not a real conflict. The memory file's 2026-11-17 update moved planners to Opus because Fable was unavailable. Only its one-line description was stale; it is fixed.
- Checked: SKILL.md:197 says `/step` has no `SendMessage`; SKILL.md:350 asks the "unit pane" question while §7.2's pane (agent-world:S31) is unbuilt; agent-world:S9 is planned.
- Not re-checked here: turns per agent, the prefix-changed comparison with agent-world:S22-agent-world:S24, the 57-finding inventory.
- The 2.2M "found: rework" figure marked "measured" above is the first context-reuse study's and was not re-checked here or by the returns check. The 2.81M wait-turn figure is the only large saving confirmed twice.
