# Ideas from the 2026-11-24 to 2026-11-26 sessions, checked against main

Date: 2026-11-26. Status: under study. Nothing here is decided; every "proposed home" is a proposal for the owner.

Main at f356686. Owner prompt numbers (#n) are positions in the extracted prompt list (scratchpad `prompts.txt`), times UTC.

## Sources, and what is lost

Used:
- `~/.claude/history.jsonl`: every prompt the owner typed in this project from 2026-11-24 to 2026-11-26 (196 lines, read only). This is the primary source.
- Surviving main transcripts of the step sessions, read only: 6df031c4 (agent-world:S32), c0291e1d (agent-world:S27), 207d94aa (agent-world:S31), 3ab7388a (agent-world:S28), 759760c8 (agent-world:S29), f00a7f4d (agent-world:S30), 58c774a2 (agent-world:S26). They hold the assistant's answers to #129, #135, #137, #140, #143, #144, #158, #160, #166 and #176 to #178.
- Subagent prompts from session e86b3b11 (39 general-purpose spawns: paper readers, study agents, planners, builder checks) and the 40e67f0c subagent folder.
- `docs/studies/` (all eight folders), the agent-world:S20 spec and split plan, `.claude/backlog/items/*.md` (Decisions and Deferred), `git log` on main.
- `docs/studies/2026-11-25-s20-review/study.md` is the backbone for the assistant's proposals (its rows A1 to A57 and D1 to D14). It was checked at 2c312cf, before agent-world:S26 to agent-world:S32 landed. Every row used here is re-checked on main.

Unrecoverable:
- The assistant's side of sessions e86b3b11 (2026-11-24 to 2026-11-26) and 40e67f0c (2026-11-25 to 2026-11-26). The 40e67f0c transcript is 0 bytes. The e86b3b11 file now holds only this session, from 2026-11-26 21:58, and has no compaction summary. What the assistant proposed there survives only where a subagent prompt, a study or an item quotes it.
- Checked: none of the 34 project transcripts holds a compaction summary of e86b3b11 or 40e67f0c (each summary found belongs to its own session; read-only scan, 2026-11-26).
- The images the owner pasted (#42, #62, #137, #158, #166, #177, #193).
- The logic-layer views mock (lost with a scratchpad, described in `logic-layer-plans/study.md`), and the paper PDFs, which are in the owner's Windows Downloads, not the repo.

## Ideas and their status

Status counts (67 ideas): built 20, recorded 11, under study 17, partly built 6, declined (owner) 1, missing 6, rejected (study) 2, deferred record (open) 3, owner action pending 1.

"Recorded" means a decision, a deferred record or a memory line holds the idea, but nothing is built. "Under study" means it lives only in a study or in spec §12. "Missing" means no file on main records it. Where an open deferred record holds an idea, its status cell names the record.

| id | Idea | Source | Status on main | Where | Proposed home |
|---|---|---|---|---|---|
| I1 | Tree view of an idea, its steps and tasks, in a local browser page like world-live, fed by a schema from the backlog | #2-#11 (2026-11-24) | built | agent-world:S17 (closed): `.claude/tools/backlog-view/`, `lib/view-schema.mjs`, `lib/view-tree.mjs` | nothing |
| I2 | A step that is too big, out of scope or another responsibility branches into child steps; steps are not ticket-sized and each keeps its own tasks | #12 | built | agent-world:S18 (closed): split proposals, `lib/split-rules.mjs`; agent-world:S21 order as position | nothing |
| I3 | Pick between design versions methodically (PDCA, fixed marks) with a second opinion from the advisor | #13 | recorded | Practice in every study since (marks fixed before data, e.g. logic-layer `marks.md`, speculation `marks.md`); memory "studies via subagents with advisor" | nothing |
| I4 | Edit the backlog, and send requests to Claude, from the page itself (beyond read-only) | #16, #17; agent-world:S18 decision 2026-11-24 (follow-up 3 "requests from the page") | under study | agent-world:S17 decision: "editing in the page stays under study"; no POST route in `.claude/tools/backlog-view/`; no item | new item (after agent-world:S20), owner to rank |
| I5 | New sessions must be able to pick up work from what the page shows; decisions shown well in the UI, options in natural language | #17 | built | Item panes render `## Decisions` (agent-world:S17); agent-world:S31 unit pane shows History with rulings; agent-world:S32 `step-resume.mjs` for resuming a step | nothing |
| I6 | "What Claude changed, as a tree": organise Claude's changes into readable chunks, ideally while Claude works | #20; agent-world:S18 decision 2026-11-24 (follow-up 2) | partly built | agent-world:S31 unit pane has Changed per task and step (`lib/unit-changed.mjs`, `lib/unit-pane.mjs`), filled after commits; no live view during a running task; owner found it too tall (agent-world:S20-D5) | decision on agent-world:S20 whether agent-world:S31 closes it; live part a new item |
| I7 | Order of reading a change: why first, then what changed, then whether it is safe | #22; agent-world:S18 decision | built, different order (spec §7.2) | agent-world:S31 `lib/unit-pane.mjs` rows: name and why, summary, ladder, safe, changed, history; spec §7.2 puts Safe? before Changed, against the owner's why, what changed, safe | nothing |
| I8 | A schema-like logic layer for plans that renders as a navigable structure for humans and still serves agents | #29, #31, #33, #38 | built | agent-world:S29 (rules blocks in specs, `.claude/rules/spec-rules.md`, `lib/spec-rules.mjs`, `lib/plan-trace.mjs`), agent-world:S30 (rules pane) | nothing |
| I9 | The rules views complement each other: keep all, drop "As written" since the rule pane shows the original sentence | #40 | built | agent-world:S30: Rules, Flow and Trace tabs, no "As written" (agent-world:S30 ruling 2026-11-26) | nothing |
| I10 | How a step with 8 parts of 5+ tasks runs: tasks one by one or batched; lanes for agent-world:S9 | #40, #42 | built | Speculation-and-lanes study; agent-world:S26 lanes (built, status `built`), agent-world:S28 read ahead | nothing |
| I11 | Let Claude batch terminal commands from an educated guess instead of waiting on each | #40, #47 | built | agent-world:S19 (closed): "Batch reads" in all four agent files | nothing |
| I12 | Queue owner prompts between tasks | #47, #49 | declined (owner) | Declined by the owner (#49 "I don't care about queueing prompts between tasks for now"); spec §12 | nothing |
| I13 | Cache health: aim for cache reads and writes within a session to spend fewer tokens | #49 | built | agent-world:S19: "No idle past the cache"; 1-hour subagent cache rejected (spec §12, measured loss); idle compaction later (§12) | nothing |
| I14 | Studies exist to be built: "everything so far" means every thread discussed | #54 | recorded | Memory "studies lead to builds"; agent-world:S20 is the build of the five 2026-11-24 studies | nothing |
| I15 | The same bottlenecks recur at every scope (task, step, idea): one recursive unit | #61 | built | Recursive-decomposition study; spec §5 "One unit, every level"; agent-world:S21-agent-world:S25, agent-world:S31 | nothing |
| I16 | Read ADaPT and six related papers, one reader per paper, reconciled, each reader checking with the advisor | #62, #63, #65 | built | `docs/studies/2026-11-24-recursive-decomposition/papers/*.md` (6 notes), `adapt.md`, `study.md` | nothing |
| I17 | Information for both humans and agents: each walks its own path, both linked by goals and progress; visibility of changes and history; no loss of task quality or of how agents' information is organised | #62 | partly built | Spec §1 intent quotes the owner [owner]; summaries add to briefs, never replace them (study §3 "The owner's constraint"); agent-world:S22 ledger blocks, agent-world:S31 pane. The owner's 2026-11-26 UI feedback (agent-world:S20-D3 to D8) shows the human path is not done | fix agent-world:S20-D3 to D8 to close agent-world:S20 |
| I18 | Research gaps are "ours to solve with CC and this project": educated-guess proposals, brainstorming, trials when useful | #66, #67, #68 | built | Trials: `recursive-decomposition/trial/`, `retrial-s19/`; marks fixed first | nothing |
| I19 | Order values generated on creation as positions, so ids never clash | #70 q2 | built | agent-world:S21 (closed), spec §5.10, `lib/backlog-order.mjs` | nothing |
| I20 | Fix waves are part of the item, not their own thing ("a human reader won't be looking for wave fixes, just the end result") | #70 q7 | built | Spec §5.11; SKILL.md **Fix waves.** paragraph (one collapsed History line per wave); agent-world:S31 pane | nothing |
| I21 | Deferred items kept in check: linked, displayed, grouped when similar or related | #70 q8 | built | agent-world:S25 records and `lib/deferred-match.mjs` (exact grouping), agent-world:S31 Deferred node; grouping by meaning "later" (spec §12) | see deferred section below |
| I22 | Stop recomputing: the idea was planned, then each task is planned again; reuse the context already in the plan files | #86 | built | Repeated-work study; agent-world:S28 context pack (`lib/context-pack.mjs`), validate-plan rule list in planner.md; agent-world:S32 | nothing |
| I23 | Run each child step from a fresh orchestrator session (repeated-work A; review D13) | #89; s20-review A38, D13 | under study | Owner practice (/clear before each /step, history 2026-11-26); no CLAUDE.md or SKILL.md line says it. Necessary, not sufficient (agent-world:S25 fresh session still 12.9M) | one CLAUDE.md line (trivial, done directly) |
| I24 | A new session that starts with everything from the papers, studies and prototypes: a single entry point or handoff | #90, #149, #150 | missing | Session digest and `step-resume.mjs` cover one step's ledger only; studies have no index; no handoff file | new item: a studies index plus a session handoff the digest points to |
| I25 | progress.md as a view rebuilt from the brief, report and review files, not written by hand (a paused step left it missing) | #98, #99 | missing | progress.md is still hand-written (SKILL.md section 4 "Ledger blocks"); `step-resume.mjs` reads it, does not rebuild it | new item, or a deferred record on agent-world:S20 |
| I26 | Model switches must be warranted, because caches are not shared across models | #106 | recorded | Memory `subagent-models-sonnet-only.md` update 2026-11-25; SKILL.md model table (line ~396) has no such line | decision on agent-world:S20, then one SKILL.md line |
| I27 | One subagent per step that implements every task | #108 | rejected (study) | Repeated-work study "Rejected by the numbers": 3.5x to 4.5x the cache reads of fresh spawns | nothing |
| I28 | Agents advance work for later agents: one agent's discoveries reach the next before it spawns | #111, #113 | built | agent-world:S28: implementer N writes `task-<N+1>-prep.md`, the reviewer checks it, fates used/stale/discarded | nothing; see I45 for its effect |
| I29 | A RAG tool or Hindsight for re-reading | #111, #113 | rejected (study) | Context-reuse study §F: not now; revisit only for memory spanning months | nothing |
| I30 | Evaluate Claude SDK, MCP, hooks and mods to augment the system | #113 | partly built | Context-reuse study §E; agent-world:S27 built the PostToolUse read log (`.claude/hooks/read-log.sh`); a SubagentStart hook to inject a handoff file was not built | with I33 |
| I31 | Improve one axis without hurting another; do it "in a good and measured way"; returning only status may break other parts | #114, #115 | built | agent-world:S32: reversal triggers against the agent-world:S25 baseline (`s25-baseline.md`); short returns superseded (returns-and-orchestrator check) | nothing |
| I32 | Orchestrator context size | #114, #115 | built | agent-world:S32: `lib/orchestrator-measures.mjs`, `spawn-wait.mjs`, `step-resume.mjs` (print hygiene) | nothing |
| I33 | Step handoff file `handoff.md`: reviewed found:/open: lines plus facts with re-check commands (ACE-style itemised deltas), maybe injected by a SubagentStart hook | context-reuse proposal 7 and §B | under study | Only in `docs/studies/2026-11-25-context-reuse/study.md`; review A46 "not in agent-world:S20" | new item after agent-world:S20, measured against agent-world:S28's note |
| I34 | Sonnet orchestrator; rulings and fix briefs go to a fresh Opus spawn | #115; s20-review D12 | recorded | agent-world:S20 decision 2026-11-25 "come later and have no item yet"; memory update 2026-11-25 | new item |
| I35 | Script-built briefs: a brief carries only the plan Context lines a task names; ledger bookkeeping scripts | s20-review D6 (A41, A52); agent-world:S20 decision 2026-11-25 | recorded; overlaps agent-world:S27-D2 (open) | agent-world:S20 decision "no item yet"; overlaps open agent-world:S27-D2 (briefs omit the Context sections an Interfaces line names) | new item; take agent-world:S27-D2 into it |
| I36 | A re-ranking task under the Order step | #122 | partly built | Done once by hand: commit d8684ff "re-rank the children"; agent-world:S21 is closed and has no re-rank tool or rule | decision on agent-world:S20: keep manual, or a small item |
| I37 | Lanes built last, inside agent-world:S20 | #124 | built | agent-world:S26 status `built` (merge 17dda7c) | nothing |
| I38 | Would lanes cost fewer tokens, since work is advanced? | #122 | under study | Lanes marks not measured: `step-measures.mjs:259` still prints "not recorded yet: ... lanes (P6)" | evidence on agent-world:S26 after agent-world:S9's first lane pair |
| I39 | Reviewer findings: one big fix pass at the end against small passes; the assistant's "middle option" (fix at once only what is critical or what a later task uses; send the rest to the branch fix wave) | #129 | missing | Answered in session 6df031c4 (2026-11-26 03:19) and offered as a study; nothing recorded | deferred record or decision on agent-world:S20; measure with agent-world:S32's task fix rounds against branch waves |
| I40 | The section 8 question must name only what the view shows | agent-world:S32 decision 2026-11-25; #135, #137 | recorded, fix incomplete | agent-world:S32 decision 2026-11-25 ("the question wording needs fixing"); SKILL.md:601 still asks "(its ledger page, summaries and rungs)". The view has a unit pane; the ledger is only a link that opens progress.md as a file | deferred record on agent-world:S20 (SKILL.md:601) |
| I41 | A merged task's pane showed its plan boxes unchecked (`[ ] Step 1...5`), as if nothing was done | #137 (assistant's reading, session 6df031c4) | missing | Not recorded; agent-world:S31's unit pane may have replaced that view, not verified in a browser | check in the page, then a deferred record on agent-world:S20 or nothing |
| I42 | Pointer prompts skip the advisor: steps carry enough context | #140 | recorded | Memory `advisor-before-complex-prompts.md` (2026-11-26) | nothing |
| I43 | Task briefs read badly for a person ("I honestly wasn't sure at what was I looking at") | #143 | agent-world:S20-D3 (open) | agent-world:S20-D3 (open): the task pane renders the brief as a raw plan excerpt | fix with agent-world:S20-D3 |
| I44 | Owner tasks that agent-world:S27 left: the search gate, the auto-mode move and the graph indexing of `.claude/tools` | #144; s20-review A44/D9, A56 | owner action pending; agent-world:S27-D8, agent-world:S27-D9, agent-world:S27-D11 (open) | agent-world:S27 Evidence: "owner still to apply proposals/fff-bash-gate, owner/automode-move.diff and the D9 change"; agent-world:S27-D8, D9, D11 open | owner applies; then close agent-world:S27-D8, D9, D11 |
| I45 | Did agent-world:S28's read-ahead help or hurt? | #176, #177, #178 | under study | agent-world:S29 close-out: "No evidence yet that read-ahead saves work"; prep notes 3 used, 3 stale. agent-world:S28's reversal trigger is "stale above half": 3 of 6 is exactly half | evidence line on agent-world:S28; owner decision at the next step |
| I46 | The ledger figures are wrong: only a task's first pass counts and "tokens" is final context, not usage | #158, #160 | agent-world:S20-D1, agent-world:S20-D2 (open) | agent-world:S20-D1, agent-world:S20-D2 (open) | fix to close agent-world:S20 |
| I47 | Task time and tokens vanish while a step is in progress | #177 | missing | Cause found in session 759760c8: the ledger had durations as `3m56s` and `lib/view-ledger.mjs` reads only `<n> s`; fixed by hand in that ledger, the reader still drops other forms silently ("cost unknown"). agent-world:S17's 2026-11-23 ruling shows "unknown" for an unreadable row on purpose; the gap is that nothing pins the duration form on the writer's side (SKILL.md, the orchestrator) | deferred record on agent-world:S20 (`lib/view-ledger.mjs`) |
| I48 | Web UI feedback: task pane, harmony, Changed height, History boxes, navigation back, the hidden summary row | #166 | agent-world:S20-D3 to agent-world:S20-D8 (open) | agent-world:S20-D3 to agent-world:S20-D8 (open) | fix to close agent-world:S20 |
| I49 | agent-world:S20 stays open for owner QA and revalidation of the deferred records | #187 | recorded | agent-world:S20 decision 2026-11-26; agent-world:S26 left `built` (f356686) | nothing |
| I50 | The logic-layer views mock the owner liked | #18, #20, #40 | recorded | Lost with the session scratchpad; described in `logic-layer-plans/study.md` "Mock and owner feedback"; agent-world:S30 built from that description | nothing |
| I51 | Paper PDFs | #62, #63, #114 | recorded | PDFs live in the owner's Windows Downloads; notes on the six are in `papers/`; ACE (2510.04618) and MAST (2503.13657) are summarised in `context-reuse/returns-and-orchestrator.md` only | nothing, or copy the PDFs' citations into a study index (I24) |
| I52 | A step's stable prefix changed 31 times in agent-world:S25 against 2 to 5 before; cause unknown, "worth one look" | s20-review A5 | under study | No item, no study after the review | deferred record on agent-world:S20 or nothing |
| I53 | Hooks that enforce the batching rules; sandbox auto-allow with a cargo trial | command-batching; spec §12 | under study | Spec §12 "later, if 10.1 shows the rules ignored" | nothing |
| I54 | Explicit-quantifier pass, blind test on another step | logic-layer; spec §12 | partly built | agent-world:S29 made "every clause names its set" an authoring rule (`.claude/rules/spec-rules.md`); the blind test is not run | nothing |
| I55 | Failure checklist in reviewer briefs (study revision 9) | recursive-decomposition; spec §12 | under study | Spec §12 "later, from `## Attempts` rows; measured" | nothing until Attempts data |
| I56 | Named bindings and part summaries for split children (revision 10) | recursive-decomposition; spec §12 | under study | After agent-world:S9's pilot marks (spec §11, §12) | nothing until agent-world:S9 |
| I57 | Depth limit on re-splitting; OR plans for known unknowns (ADaPT) | `adapt.md`; s20-review A31 | under study | Not in agent-world:S20; rated low value (rare path) | nothing, or a deferred record on agent-world:S20 |
| I58 | Edit speculation in a second worktree; tooling-only speculation | speculation study; spec §12 | under study | Later, if first-pass clean reaches about 0.8 (agent-world:S25: 0.63) | nothing |
| I59 | Index regenerated only on main (option B) | speculation; spec §12 | under study | Owner's; changes a CLAUDE.md rule | owner decision |
| I60 | Narrower per-task reviews; merge pure-text tasks into one review | repeated-work E; context-reuse §D | under study | "Hold until measured"; no measurement planned | nothing until agent-world:S32's fix-round numbers |
| I61 | Review package that runs the plan's named task commands beside the diff | context-reuse proposal 6; s20-review A47 | under study | Not built: the superpowers `review-package` script gives the diff only | new item with I35 |
| I62 | Saboteur writes a report file | returns-and-orchestrator q4; s20-review A55 | under study | `.claude/agents/saboteur.md` still returns its result only | deferred record on agent-world:S20 |
| I63 | Advisor only at small context (before the planner spawn, at close-out) | context-reuse proposal 4; s20-review A54 | partly built | Memory narrowed advisor use to prompts with own rulings (2026-11-26); where the advisor runs is not decided | with I34 |
| I64 | Warm resume (SendMessage) for fix rounds within the cache window | cache study; context-reuse §A; spec §12 | under study | Owner's open question; SKILL.md:197 has no SendMessage; pays only inside about 5 minutes and under about 60k | nothing |
| I65 | Triage of deferred records: dismiss trivial ones by rule, infer touches from the text | s20-review D11; agent-world:S31 ruling 2026-11-26 | recorded (agent-world:S31 ruling) | agent-world:S31 ruling: the dismissal rule stays undecided and is the owner's; agent-world:S31 shows unknown-touches records as their own group | owner decision; see deferred section |
| I66 | Grouping deferred records by meaning | spec §5.12, §12 | under study | "Later, if exact grouping misses" | nothing |
| I67 | step-measures still prints "not recorded yet: read-ahead time and waste (P8), lanes (P6), untraced rules and rulings (P9)" although agent-world:S28 and agent-world:S29 are closed and agent-world:S26 is built | found here (same class as review A24) | missing | `.claude/tools/step-measures.mjs:259` on main | deferred record on agent-world:S20 |

### Review rows that moved since 2c312cf

These s20-review rows said "not in agent-world:S20" and are now built:
- A9 (`/fewer-permission-prompts`): done in 3a23c9f (agent-world:S19 decision).
- A24 (summary errors): `step-measures.mjs:259` no longer lists summary errors (agent-world:S32).
- A39, A40 (planner context pack, rule list in planner.md): agent-world:S28 rulings, `lib/context-pack.mjs`.
- A43 (a found: gap is a finding; the branch review reads every task's found:/open:): `.claude/agents/reviewer.md:47` and `:64`.
- A45 (note for N+1): agent-world:S28.
- A49, A50, A51 (orchestrator measures, spawn-and-wait, resume digest): agent-world:S32, `lib/orchestrator-measures.mjs`, `spawn-wait.mjs`, `step-resume.mjs`.
- agent-world:S24-D4 (branch-review prompt fields): `reviewer.md:64` returns the full contract.
- A14, A44 and A56: A14 stays deferred; A44 (D9) and A56 are owner actions (I44).

## Ideas worth a backlog entry: missing, or only in a study with no item

1. **I25: progress.md rebuilt from the brief, report and review files.** It is missing. Pausing a step left it missing (#98), and every reader (view, measures, resume) depends on that hand-written file.
2. **I24: one entry point for a new session.** It is missing. The studies, papers and prototypes have no index, and the owner asked for one twice (#90, #149).
3. **I67 and I40: stale text the pipeline prints.**
   - I67 is missing: `step-measures` still says P6, P8 and P9 are not recorded.
   - I40 is recorded and only partly fixed: the section 8 question still names a "ledger page" that the view does not have. That wording confused the owner on agent-world:S32.
   - Each is a one-line fix that fits agent-world:S20's close.
4. **I47: durations the ledger reader cannot parse show as "cost unknown".** It is missing. It sits in the same file as agent-world:S20-D1 and D2.
5. **I39: when to fix a finding at once and when to batch it.** It is missing. The "middle option" already has a cheap measure: agent-world:S32's task fix rounds against branch fix waves.
6. **I23: a fresh session per step.** It is under study. It would be one CLAUDE.md line.
7. **I62: the saboteur writes a report file.** It is under study.
8. **I34 (a Sonnet orchestrator) and I35 (script-built briefs) are recorded but have no item.** The owner said both "come later". I35 would take agent-world:S27-D2.

## Deferred records

`backlog-check --check` exits 0. It lists 60 records as deferred-stale (open, passed over by three or more later steps). Across all items 240 records exist: 214 open, 19 taken, 7 dismissed.

### Scope first

- **World-code records, 43 open** (agent-world:S1, agent-world:S5, agent-world:S10 to agent-world:S14, agent-world:S16). They were back-filled from closed ledgers, and most touch `unknown`. They concern Rust world code, not the pipeline, so they cannot close agent-world:S20. Proposed: keep them open for agent-world:S9 and the world steps. Dismiss agent-world:S5-D1, a dispatch line and not a finding. Revalidate the status lines that carry minors "carried to the final round" against that round: agent-world:S13-D8, agent-world:S13-D9, agent-world:S13-D10, agent-world:S14-D1, agent-world:S14-D2, agent-world:S16-D1 and agent-world:S16-D2. The pipeline records of the same form (agent-world:S17-D1 to D3, agent-world:S18-D1 to D6, D8, D9) get the same disposition.
- **Pipeline records, 171 open** (agent-world:S17 to agent-world:S32). Only these bear on closing agent-world:S20.

### Pipeline records by theme

Themes are by touched file (as in `lib/deferred-match.mjs`), or by the item when touches are `unknown`. Each of the 171 open pipeline records is in exactly one theme; the appendix gives each one's proposed disposition.

| Theme | Count | Records |
|---|---|---|
| Early pipeline (agent-world:S17 to agent-world:S22) | 19 | agent-world:S17-D1, agent-world:S17-D2, agent-world:S17-D3, agent-world:S18-D1, agent-world:S18-D2, agent-world:S18-D3, agent-world:S18-D4, agent-world:S18-D6, agent-world:S18-D8, agent-world:S18-D9, agent-world:S19-D1, agent-world:S19-D2, agent-world:S21-D1, agent-world:S21-D2, agent-world:S21-D3, agent-world:S22-D1, agent-world:S22-D2, agent-world:S22-D3, agent-world:S22-D4 |
| View look, navigation, panes | 32 | agent-world:S18-D5, agent-world:S20-D3, agent-world:S20-D4, agent-world:S20-D5, agent-world:S20-D6, agent-world:S20-D7, agent-world:S20-D8, agent-world:S26-D2, agent-world:S30-D1, agent-world:S30-D2, agent-world:S30-D3, agent-world:S30-D4, agent-world:S30-D5, agent-world:S30-D6, agent-world:S30-D7, agent-world:S30-D8, agent-world:S31-D5, agent-world:S31-D7, agent-world:S31-D8, agent-world:S31-D9, agent-world:S31-D10, agent-world:S31-D14, agent-world:S31-D15, agent-world:S31-D16, agent-world:S31-D17, agent-world:S31-D18, agent-world:S31-D19, agent-world:S31-D20, agent-world:S31-D21, agent-world:S31-D22, agent-world:S31-D23, agent-world:S31-D13 |
| Ledger cost, tokens and measures | 28 | agent-world:S20-D1, agent-world:S20-D2, agent-world:S23-D3, agent-world:S23-D4, agent-world:S23-D5, agent-world:S23-D6, agent-world:S23-D7, agent-world:S23-D8, agent-world:S23-D9, agent-world:S23-D10, agent-world:S23-D11, agent-world:S23-D12, agent-world:S23-D13, agent-world:S23-D14, agent-world:S23-D15, agent-world:S23-D16, agent-world:S23-D17, agent-world:S23-D19, agent-world:S27-D6, agent-world:S27-D7, agent-world:S32-D1, agent-world:S32-D2, agent-world:S32-D3, agent-world:S32-D4, agent-world:S32-D5, agent-world:S32-D6, agent-world:S32-D7, agent-world:S32-D20 |
| Agent and skill text (agent-world:S24) | 11 | agent-world:S24-D1, agent-world:S24-D6, agent-world:S24-D7, agent-world:S24-D8, agent-world:S24-D10, agent-world:S24-D11, agent-world:S24-D12, agent-world:S24-D13, agent-world:S24-D14, agent-world:S24-D15, agent-world:S24-D16 |
| Deferred-records tools | 22 | agent-world:S25-D1, agent-world:S25-D2, agent-world:S25-D3, agent-world:S25-D4, agent-world:S25-D5, agent-world:S25-D6, agent-world:S25-D7, agent-world:S25-D8, agent-world:S25-D9, agent-world:S25-D10, agent-world:S25-D11, agent-world:S25-D12, agent-world:S25-D13, agent-world:S25-D14, agent-world:S25-D17, agent-world:S25-D18, agent-world:S25-D19, agent-world:S25-D20, agent-world:S25-D21, agent-world:S25-D22, agent-world:S25-D23, agent-world:S25-D24 |
| Lanes | 13 | agent-world:S26-D1, agent-world:S26-D3, agent-world:S26-D4, agent-world:S26-D5, agent-world:S26-D6, agent-world:S26-D7, agent-world:S26-D8, agent-world:S26-D9, agent-world:S26-D10, agent-world:S26-D11, agent-world:S26-D12, agent-world:S26-D13, agent-world:S26-D14 |
| Hooks and settings | 8 | agent-world:S27-D1, agent-world:S27-D2, agent-world:S27-D3, agent-world:S27-D4, agent-world:S27-D8, agent-world:S27-D9, agent-world:S27-D10, agent-world:S27-D11 |
| Read ahead and context packs | 12 | agent-world:S28-D1, agent-world:S28-D2, agent-world:S28-D4, agent-world:S28-D5, agent-world:S28-D6, agent-world:S28-D7, agent-world:S28-D8, agent-world:S28-D9, agent-world:S28-D10, agent-world:S28-D11, agent-world:S28-D12, agent-world:S28-D13 |
| Rules (agent-world:S29, agent-world:S30 sources) | 10 | agent-world:S29-D1, agent-world:S29-D2, agent-world:S29-D3, agent-world:S29-D4, agent-world:S29-D5, agent-world:S29-D6, agent-world:S29-D7, agent-world:S29-D8, agent-world:S29-D9, agent-world:S29-D10 |
| Review and record readers | 6 | agent-world:S31-D1, agent-world:S31-D2, agent-world:S31-D3, agent-world:S31-D4, agent-world:S31-D11, agent-world:S31-D12 |
| Orchestrator, spawn-wait, resume | 10 | agent-world:S32-D9, agent-world:S32-D10, agent-world:S32-D11, agent-world:S32-D12, agent-world:S32-D13, agent-world:S32-D18, agent-world:S32-D19, agent-world:S32-D21, agent-world:S32-D22, agent-world:S32-D23 |

Overlaps across themes and with the ideas:
- **Owner QA:** agent-world:S20-D3 to D8 hold I17, I43 and I48. agent-world:S20-D8 and agent-world:S31-D23 are one fault, and agent-world:S31-D19 and agent-world:S31-D20 are among the causes of the agent-world:S19 re-run fail that hides the row.
- **One cost-table reader in two copies:** agent-world:S20-D1, agent-world:S32-D5 and agent-world:S32-D6 (`COST_HEADER` and `HEADER`), with I46 and I47.
- **SKILL.md wording, 19 records:** agent-world:S20-D2, agent-world:S25-D10, D11, D12, D14, agent-world:S26-D4, D6, D10 to D14, agent-world:S28-D6, D7, D11, agent-world:S32-D12, D19, D22, D23, plus I40. One wording pass could take them all.
- **The same CLI fault in two scripts:** agent-world:S25-D19 and agent-world:S32-D18 both take a following flag as a value.
- **Copied `fill` test helpers:** agent-world:S28-D5, agent-world:S29-D9 and agent-world:S32-D13. The fix is to import it from `step-unit-text.test.mjs`.
- **Briefs:** agent-world:S27-D2 overlaps I35.
- **Waiting on the owner:** agent-world:S27-D8, D9 and D11 are part of I44.

### Already fixed or obsolete on main (evidence)

Fixed records are proposed for closing as fixed, with their commit; the others for dismissal.

- **agent-world:S19-D1, fixed.** d60f571 "fresh re-review inputs (agent-world:S19)". The "plus item 2's inputs" text is gone from SKILL.md, and `retrial-s19/answers-full.md:85` says the same. The pane's rule gap stays (agent-world:S31-D20): a carried minor is never closed by a later fix, so the pane still shows it.
- **agent-world:S32-D21, fixed.** No line of the agent-world:S20 spec now calls the pane a design. The only "design" lines are 1, 8 and 191.
- **Duplicates with the same text:** agent-world:S23-D4 and agent-world:S23-D16, agent-world:S23-D5 and agent-world:S23-D19, agent-world:S23-D10 and agent-world:S23-D11. Propose dismissing the later id of each pair.
- **Moot while `KNOWN_DUPLICATE_KEYS` is empty:** agent-world:S21-D1, agent-world:S21-D2.
- **Process notes with nothing to change:** agent-world:S10-D1, agent-world:S24-D11, agent-world:S25-D1 (red run not observed), agent-world:S29-D5, agent-world:S29-D10 (commit-subject differences), agent-world:S23-D17 (a deliberate choice).
- **Ledger documents on closed steps:** agent-world:S25-D22, agent-world:S31-D21, agent-world:S32-D9. These are historic files. Propose dismissing them. agent-world:S27-D9 stays open, because the owner still uses that file for the D9 change.

Checked and still open on main: agent-world:S30-D1 (`appendFileSync` import still at line 4), agent-world:S30-D2 (the header still documents `rulesTab(data, index, found)`; the function at :102 takes `data`), agent-world:S24-D1 ("(Task 5)" at SKILL.md:337), agent-world:S27-D6 (spreads at `orchestrator-measures.mjs:181`, `:327`, `:328`), agent-world:S28-D2 (the import at line 5), agent-world:S32-D6, agent-world:S27-D10 (`settings.json:66`), agent-world:S20-D8 and agent-world:S31-D23 (`SUMMARY_ROW = false` at `unit-pane.mjs:210`), agent-world:S18-D4 (the badge at `view-tree.mjs:107`).

### Proposed triage

Counts over the 171 open pipeline records, from the appendix:

| Disposition | Count | Which |
|---|---|---|
| Fix to close agent-world:S20 | 32 | agent-world:S20-D1, D3 to D8, agent-world:S31-D19, agent-world:S31-D20, agent-world:S31-D23, agent-world:S32-D5, agent-world:S32-D6, agent-world:S25-D24, and the 19 SKILL.md records in one pass. Add new records for I40, I47 and I67 |
| Close as fixed | 2 | agent-world:S19-D1 (d60f571), agent-world:S32-D21 (spec reconciled) |
| Dismiss, by the owner's rule (agent-world:S31 ruling) | 13 | duplicates, moot, process notes and ledger documents, as listed above. Two more outside this set: agent-world:S10-D1 and agent-world:S5-D1 |
| Revalidate against the step's final fix wave | 11 | agent-world:S17-D1 to D3, agent-world:S18-D1 to D6, D8, D9 (status lines with minors carried to the final wave) |
| Owner | 4 | agent-world:S27-D8, D9, D10, D11 |
| Keep open | 109 | test coverage and parser edges, taken when a step edits their files |

There are 43 world-code records. agent-world:S5-D1 and agent-world:S10-D1 are dismissed, and seven are revalidated (agent-world:S13-D8 to D10, agent-world:S14-D1, D2, agent-world:S16-D1, D2). The other 34 stay open for agent-world:S9 and the world steps.

## The owner's prompts that carry ideas, verbatim

Slash commands, one-word approvals and an unrelated personal question are left out.

**#2, 2026-11-24 02:36 UTC (session e86b3b11)**

> Please look into the concept of tree visualization on prompts, how to decompose an idea, etc...
> Search in the web for more details, about theory, implementation and I also want you to brainstorm how could this fit into our current development pipeline.

**#3, 2026-11-24 02:58 UTC (session e86b3b11)**

> Yes, I start seeing those problems you mention. Hard to keep track of things, lot's of small moving parts, seems like git is starting to feel unmanageable for all LLMs changes, etc..

**#4, 2026-11-24 03:06 UTC (session e86b3b11)**

> I don't think there's noise right now. So A is a no-go.
> I would think I want a current, and maybe in the future it works for complex ideas? Or for steps, to better visualize, which ties into C

**#5, 2026-11-24 03:11 UTC (session e86b3b11)**

> Proceed with the browser page. Maybe a project similar to world-live, where you pass a schema or something to automatically view the tree + contents from an item linked to the backlog or in the backlog, you know what I mean? Let's discuss this better before implementing

**#6, 2026-11-24 03:36 UTC (session e86b3b11)**

> Looking for now, let's also explore the capabilities of working on it in the future, how it would look like?

**#10, 2026-11-24 05:08 UTC (session e86b3b11)**

> For new steps, for example, if I wanted to see the tree view from S9, what would I have to do?

**#11, 2026-11-24 05:10 UTC (session e86b3b11)**

> The idea is for us to pick apart a bigger idea, into it's smaller components, and display it through a tree view. What if I want to plan S9 and wanna see all it's components?

**#12, 2026-11-24 05:13 UTC (session e86b3b11)**

> If a step is too big or needs changes that are out of scope, or it's another responsibility, then let's branch an idea into multiple steps. The idea is not to make steps too small tho, not like tickets, each step should have their own tasks, but should also be splitted in a smart way. What do you think?

**#13, 2026-11-24 05:27 UTC (session e86b3b11)**

> Is there a way to approach this with a more methodical approach? to study and detect which version serves the most, or do we have to build, try, refine, basically implementing the PDCA? Also, spawn an advisor to ask about which version is best. I think the second looks good, but still want another opinion.

**#16, 2026-11-24 05:41 UTC (session e86b3b11)**

> Also, isn't this a great opportunity to also put that functionality in the backlog live page? A small web UI to read, and implement the proposal you gave me, inside the page itself, this of course would expand beyond the 'read only' idea, I'm fine with it.

**#17, 2026-11-24 05:48 UTC (session e86b3b11)**

> My fear with option 1 is that, will new claude sessions be able to pick up the tasks with the given context? Can the decisions be shown through the UI well? I guess the options should be natural language.

**#18, 2026-11-24 05:49 UTC (session e86b3b11)**

> Sounds good. Do the mock.

**#20, 2026-11-24 05:58 UTC (session e86b3b11)**

> Looks good. Of course I would want each part to show the tasks, the UI be a bit more complete. I like the simple design it has. Maybe a good integration with Claude could do wonders. Also, if it could somehow organize claude changes into comprehensible chunks of information, or in a structured way, such a tree view, while claude does the live changes, it would be great. It's been kinda obfuscating all claude changes because some steps/tasks are so big.

**#22, 2026-11-24 06:01 UTC (session e86b3b11)**

> I want to understand first the why, then the what changed, last if it's safe.

**#29, 2026-11-24 07:38 UTC (session e86b3b11)**

> I also want to talk with you about: Plans have becoming more complex and difficult to read for humans, while they are optimized for agents. I was wondering...
> With your logic-oriented nature, what do you think about having a document for the agent instruction written in a schema-like, and so it could render inside the project as a structure. The structure itself would hold information, we can expand, and navigate through them. Making its schema valuable for agents, and human readability too, what other options are there to improve on this? and what do you think about it?

**#31, 2026-11-24 07:43 UTC (session e86b3b11)**

> Isn't what you're proposing what is already implemented in @../../../MIA/? I want to take advantage of your ability to understand natural language and understand logic-heavy text.
> Also, to start the S9 pilot in a new session, how to?

**#33, 2026-11-24 07:47 UTC (session e86b3b11)**

> Study the logic-layer plan idea.

**#35, 2026-11-24 07:49 UTC (session e86b3b11)**

> Do it through subagents and they should ask the advisor.

**#36, 2026-11-24 07:49 UTC (session e86b3b11)**

> PAss the infor you already found so they don't see the same websites

**#38, 2026-11-24 08:11 UTC (session e86b3b11)**

> Can follow it, but it's too text heavy or compacted. A way to improve following, visualization would be good, remember the idea is for this to be rendered inside the backlog web UI.

**#40, 2026-11-24 08:27 UTC (session e86b3b11)**

> Looks amazing. Do I have to pick between all of those? how expensive is this per step? I feel like they complement and show info in their own way. Also, I do not need the `as written` when inside the layer I should be able to see original text.
> I also have another question. Let's say now a step compromises of 8 parts and each part has 5+ tasks. How would all of this work? Would tasks be implemented individually or batched? Also, now that we're talking about batching, what do you think about creating a way to allow claude to batch terminal commands so you don't way over every single one, but enqueue based on a educated guess, and speed up progress?

**#42, 2026-11-24 08:40 UTC (session e86b3b11)**

> Please, do the study. Also, I told you about a step splitting into 8 parts, because the session where I ran Step S9 returned this: [Image #1] 
> So, that's why I'm wondering how would this be approached.

**#47, 2026-11-24 14:23 UTC (session e86b3b11)**

> 1. I don't mind the persona cap problem. I am aware it needs to grow with the project.
> 2. Looks good. But I also meant for smaller instructions Claude does. Please look in the web about this, I know there are mods/harnesses that do this, between tasks also look good.
> 3. I will try with S9.
> 
> Also, with the study, what would change from the plans/backlog itself to help visualize better? Also, S9 proposal is @.worktrees/S9-v0-e-world-substance/docs/superpowers/specs/2026-11-08-v0-e-world-substance-design.md.

**#49, 2026-11-24 14:34 UTC (session e86b3b11)**

> 1. Looks good, can we pair this with good cache health so Claude aims to cache read/writes in a session to spend less tokens? Feel free to investigate about this concept.
> 2. Yes.
> 3. Approve
> 4. I don't care about queueing prompts between tasks for now
> 5. I already use prediction mode.

**#54, 2026-11-24 15:14 UTC (session e86b3b11)**

> Yes, when I said `everything so far` everything we've discussed, even the studies, that's their purpose, to build or try something new, not to discard them if we find something useful.

**#61, 2026-11-24 18:56 UTC (session e86b3b11)**

> I have a question. Since steps can divide into Parts, and some ideas can take multiple steps. Aren't we seeing a pattern here? Maybe we're starting to break down concepts better, but also, we're rediscovering the same bottlenecks but present at another stage/scope. What do you think?

**#62, 2026-11-24 20:05 UTC (session e86b3b11)**

> C:\Users\ferch\Downloads\2311.05772v2.pdf I downloaded the research paper you suggested. and these are the similar/related papers that could help us find a better solution, just give me the name and I'll download the PDF. Spawn a new subagent to gather information about the paper and compare agains what we currently have. These are the related papers for the one you mentioned/gave (2311.05772): [Image #2]
> Also, I liked the table you presented, but I feel like the problem wasn't only about caching, or batching or sequential, but also how information is presented. Humans can keep in memory so much, and with the growing size and complexity of tasks, it could be hard to visualize or understand most of it. Another problem is visibility of changes, history, etc... I also do not want to sacrifice task quality nor how the information is organized for agents, so both humans and agents can navigate through their own paths, while both are linked in goals, progress, etc...

**#63, 2026-11-24 20:10 UTC (session e86b3b11)**

> These are the papers you mentioned, I don't know whether is better for multiple agents to tackle, then one agent reconciles all the findings, or if a single agent reading all the papers is good. I would guess the first option is better, but you feel free to pick and choose, as well as use your own strategy that could help us better to achieve this.
> C:\Users\ferch\Downloads\2503.23053v1.pdf C:\Users\ferch\Downloads\2402.01817v3.pdf C:\Users\ferch\Downloads\2405.17402v2.pdf C:\Users\ferch\Downloads\2210.02406v2.pdf C:\Users\ferch\Downloads\2406.19228v1.pdf C:\Users\ferch\Downloads\2402.10178v2.pdf

**#65, 2026-11-24 20:12 UTC (session e86b3b11)**

> Also, make each reader ask the advisor for their findings before giving a result back

**#66, 2026-11-24 20:53 UTC (session e86b3b11)**

> The gap is what we are solving with the harness we're using (CC), it's capabilities, and the nature of this project, plus what we have built together.
> What we are solving is relevant to us, it is a specific problem we're finding, and we're solving for ourselves. We are planned to make educated guesses based on those studies, and create proposals that align with what we're looking for.

**#67, 2026-11-24 20:53 UTC (session e86b3b11)**

> We can even use the brainstorming skill to help us.

**#68, 2026-11-24 20:54 UTC (session e86b3b11)**

> Also, if trials are useful to do, or to make the educated guesses better, then let's run them.

**#70, 2026-11-25 01:39 UTC (session e86b3b11)**

> For the questions:
> 2. Since we're composing our view, the idea is to generate the values on creation. If the steps are created, they're numbered and ordered. On creation, there should be a clash of IDs. Give me an example where in a running task, we can see clashing ids?
> 7. I don't mind the fix waves. They should be part of something bigger, not their own independent thing, so why don't show it as part of the item itself? Not as a 'fix wave' but as the item itself. What do you think? It's good to have documentation, but a human reader won't be looking for wave fixes normally, just the end result.
> 8. Open. What do we do with this? Is there a way to link, display or keep our deferred items in check? If any deferred item is similar or related to other, it would be better to see that.

**#86, 2026-11-25 07:34 UTC (session e86b3b11)**

> Okay, we definitely this approach needs some changes. We are running implementer for each small task, as well as planner. When the idea was being discussed with u, it was planned, then each individual task is being planned too. We are not reusing compute, but recomputing when we already have most of the context sitting there. please dispatch a subagent with orchestrator details from S20, and to compare it with the context already present in the plan files. Find where where there's a coincidence of repeated work

**#89, 2026-11-25 08:24 UTC (session e86b3b11)**

> So, youre telling me that running each task in a fresh session would be more cache efficient?

**#90, 2026-11-25 08:42 UTC (session e86b3b11)**

> If I want to start a new session with all the info you had form the papers, the studies we've done, the prototypes, how would I do that? Does the current backlog project support this, or could it in the future with another tool or with a system good enough?

**#98, 2026-11-25 08:49 UTC (session e86b3b11)**

> A new session asks for progress.md file to continue with S2, is it needed? If so, create it.

**#99, 2026-11-25 08:51 UTC (session e86b3b11)**

> Are the progress files still needed once the new system settles in?

**#106, 2026-11-25 16:45 UTC (session 40e67f0c)**

> Why are we using some models on Opus and some on Sonnet? I do not have problems with using different models, but the switch should be warranted, since the caches do not share accross models. Also continue with S25

**#108, 2026-11-25 17:16 UTC (session e86b3b11)**

> In a new session, I prompted for it to continue with S25, and it is spawning a new subagent for each task, which goes against what u told be, it was a subagent per Step, and the subagent implements all the tasks

**#113, 2026-11-25 21:14 UTC (session 40e67f0c) (a fuller resend of #111, which it replaces)**

> Yes, the visibility has improved and steps are easier to read.
> Now what I want you to do, based on this task, and before you spawn any subagent, consult with the advisor. I want you spawn a subagent to study how this implementation, and want you to analyze the following:
> * I think since we're splitting bigger ideas/steps into sub-steps and/or tasks, we have achieved a good framework to decide which changes are working in the same scope or are related in work. While this happens, let's say for any given Step, a sub-agent can read/discover/analyze data and files, then later, another subagent re-read/discover/analyze(s), where there should be a way for this to not happen.
> * Agents working in a related task, can now advance work from other agents. Not really in a parallel work type way, but since the work now gets split across scoped steps with shared. One agent can find useful information or context for the subsequent agents that are going to spawn, before they do.
> 
> Maybe what I'm explaining is already present in the S20 spec and can be achieved with S26+S28+S27, I still think there's valuable info from this run. It consumed all of my tokens for this single step and I'm pretty sure there are optimizations we can do with this system.
> Perhaps using a RAG-based tool or something like https://hindsight.vectorize.io/ would fix this specific issue, but I am confident this can be solved through design/architecture.
> Also, I think doing cache reads are great, but how can we reliably lower the need of subagents to re-read data even from cache with this system?
> Feel free to search in the academic literature any paper that could help us design this system, or suggest it to me, so I could share the PDF file with you so you can access the information better. This is not a requirement, do it if you think there's value from doing this.
> Also, if there's anything that claude offers us through any SDK, or feature (like MCP, hooks, mods, etc...) to improve, augment, or build on top of this system, also evaluate that.

**#115, 2026-11-25 22:55 UTC (session 40e67f0c) (a fuller resend of #114, which it replaces)**

> C:\Users\ferch\Downloads\2503.13657v3.pdf C:\Users\ferch\Downloads\2510.04618v3.pdf
> Those are the papers you told me about.
> And from your findings, I feel weird about the proposal of returning only status. Would this fix this issue without causing another in other parts of the app? This is not something I think we can't really test this with unit tests, since it's got weird variables, and heuristics. How would this affect history, readability, speed, output quality, token spendage?
> The idea is with these changes to improve in one axis without negatively impacting other.
> Also, what can we do for the orchestrator context size? Maybe I misinterpreted your suggestion, and the idea to cut data is only what gets passed from a subagent to the orchestrator.
> I want to do this in a good and measured way, if possible.
> Also, if you plan on proceeding with further analysis, do it with subagents, you are sonnet. And now that I mention this, sometimes orchestrators are only there to do exactly that, which I would use a lower capability model such as Sonnet, and the implementer/reviewer on a higher model such as Opus.

**#117, 2026-11-25 23:14 UTC (session 40e67f0c)**

> Ask the advisor to successfully reconcile the findings.

**#119, 2026-11-25 23:41 UTC (session 40e67f0c)**

> Ok, now another agent where all the studies are taken into account, and compare it against what we currently have in the S20 step. Not only what is built, but also what's left to build.

**#122, 2026-11-26 01:59 UTC (session 40e67f0c)**

> S9 waits for all of S20.
> For the S24, my yes was it was readable, not that it was fully implemented, so yes, the question wording needs fixing.
> 
> I agree with ur findings.
> Also, with lanes, wouldn't it consume less tokens since work is being advanced?
> Also, feel free to create another task under the Order step, since now we have to consider reranking.

**#124, 2026-11-26 02:29 UTC (session 40e67f0c)**

> 1. Build it last inside S20.
> 2. Yes.

**#129, 2026-11-26 03:18 UTC (session 6df031c4)**

> Now that we're designing this, wouldn't it be better to document the findings from the reviewer from any given task, then when all the tasks from a step are completed, it does a big fix pass, or is it better small passes + reviews?

**#135, 2026-11-26 04:59 UTC (session 6df031c4)**

> What do you mean by that last question? I can see better the steps, and the tasks. What do you mean ledger page, summaries and rungs?

**#137, 2026-11-26 05:03 UTC (session 6df031c4)**

> This is what I can see in the current build of the project. [Image #1]
> And the task view: [Image #2] 
> I think there's a disconnect of what u told me to expect vs what I can see.

**#140, 2026-11-26 05:09 UTC (session c0291e1d)**

> Do steps themselves have enough context so we stop asking Opus advise for prompts before spawning a subagent, and instead just prompt the subagent to read the step info?

**#143, 2026-11-26 05:36 UTC (session c0291e1d)**

> Reading Task 3, I honestly wasn't sure at what was I looking at: [Image #3] 
> Explain to me better S27 and the tasks.

**#144, 2026-11-26 06:29 UTC (session c0291e1d)**

> Why did you leave those tasks to me instead of doing them for yourself?

**#149, 2026-11-26 06:56 UTC (session 207d94aa)**

> You're close to 5-hour window limit, write a handoff so the REPL content is not lost.

**#150, 2026-11-26 06:56 UTC (session 207d94aa)**

> The handoff will be for this same session, but another account.

**#158, 2026-11-26 08:59 UTC (session 207d94aa)**

> These numbers are not accurate btw: [Image #1] 
> Took way longer than 816 seconds between al the review and implementer passes, and more tokens than that.

**#160, 2026-11-26 09:04 UTC (session 207d94aa)**

> Just record it somewhere in S20.
> I have some feedback to analyze better in another session.

**#166, 2026-11-26 09:54 UTC (session 207d94aa)**

> Wait, since S20 is about the Web view. I do have some feedback.
> [Image #2] While the web UI design looks good, the Task view looks kinda bad. Look at the right portion of the screen. There could be better design strategies for a page like this. 
> [Image #3] between the design elements, I feel like it needs some organizing or harmony.
> [Image #4] The changed section from a step takes too much vertical space. [Image #5] The history is a bunch of cluttered boxes.
> Navegation is overall bad. No way to go back from referral parent document, and other UX problems.
> Also, I cannot see summary rows, it says: [Image #6] everywhere

**#176, 2026-11-26 16:31 UTC (session 759760c8)**

> Are subagents successfully doing read-ahead work from S28?

**#177, 2026-11-26 16:34 UTC (session 759760c8)**

> So, how is it doing? Is work now faster, or consumes less tokens?
> Don't know if it's because this step is in progress, but now I cannot see how long tasks are taking, neither how many toks.
> Above is S28, below is S29
> [Image #7] This is main.

**#178, 2026-11-26 16:36 UTC (session 759760c8)**

> My question was: Do we see any significant impact from our works of S28? Did it positively or negatively affect the system?

**#187, 2026-11-26 19:57 UTC (session 58c774a2)**

> When S26 and is finished, do not close S20. I will be doing some QA work, and giving some feedback. Also, there are lots of deferred items, which need to be revalidated and picked to see which are going to get fixed.

**#193, 2026-11-26 21:57 UTC (session e86b3b11)**

> I finished my changes for S20, which is am umbrella step for all of the changes we've discussed so far for the AI dev pipeline/backlog.
> 
> This is how it looks today on main: [Image #1]
> 
> Compared it agains what we've discussed so far.
> I haven't done the deferred work, which I think is important to close S20.
> 
> I know this conversation has been compacted multiple times, and some context has been lost, but I do have some interesting things I've chatted in this session, that I want present in the backlog. We've discussed such interesting ideas, also based on research papers to not reinvent the wheel.

## Appendix: every open pipeline record, with a proposed disposition

| Record | Theme | Disposition | What |
|---|---|---|---|
| agent-world:S17-D1 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 1: complete (commits 332df52..99a164b, review clean; minors in task-1-review.md: ledger header (the two-H1 form matches agent-world:S16's ledger, kept), trai... |
| agent-world:S17-D2 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 3: complete (commits 33813c4..8411a77, review clean; 4 minors in task-3-review.md carried to the final fix wave: renamed-duplicate id collision, ... |
| agent-world:S17-D3 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 5: complete (commits e56c3aa..e9e5b5d, review clean; 6 minors in task-5-review.md carried to the final wave: link buttons omit from=, overlapping... |
| agent-world:S18-D1 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 1: complete (commits 8ba330a..fab1b14, review clean; 3 minors deferred: cycle members counted as umbrellas in two-in-progress and the digest — on... |
| agent-world:S18-D2 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 2: complete (commits fab1b14..4dbe677, review clean; 3 minors deferred: dependencyCycles recursion throws on ~20000 chained parts (breaks never-t... |
| agent-world:S18-D3 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 3: complete (commits 4dbe677..73e906e, review clean; 2 minors deferred: --split spec path guard does not resolve symlinks; header usage comment l... |
| agent-world:S18-D4 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 5: complete (commits 44078c7..dea1e9b, review clean; 3 minors deferred: "changed since vNaN"/"v0" badge when version missing or 1 (Task 6 must ke... |
| agent-world:S18-D5 | View look, navigation, panes | revalidate: check the step's final fix wave | Task 6: complete (commits dea1e9b..e8a776a, review clean; 3 minors deferred: snapshot.mjs:4 comment width, no-writes test excludes the proposal file, ... |
| agent-world:S18-D6 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 7: complete (commits e8a776a..5d250f3, review clean; minors deferred: no RED count recorded, --dump look skipped, test is source-string only) |
| agent-world:S18-D8 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Task 9: complete (commits cd4b3e7..fa6dc5a, review clean; 5 minors deferred: section 7 close-out commit does not name the parent file; duplicate child... |
| agent-world:S18-D9 | Early pipeline (agent-world:S17 to agent-world:S22) | revalidate: check the step's final fix wave | Deferred minors (carried): split: not checked to be a file; stale "changed" badge on dropped parts; refused split: path still stat-ed; usage string om... |
| agent-world:S19-D1 | Early pipeline (agent-world:S17 to agent-world:S22) | close as fixed | Task 5: complete (commits 6df6878..0282fff, review clean; 1 minor deferred: re-review input list at SKILL.md:149-150 should say "plus item 2's inputs"... |
| agent-world:S19-D2 | Early pipeline (agent-world:S17 to agent-world:S22) | keep open | Deferred minors: orphan wrap line in SKILL.md; reviewer.md "big output" bullet relies on its scope sentence for the no-scratchpad fallback; cbm-code-d... |
| agent-world:S20-D1 | Ledger cost, tokens and measures | fix to close agent-world:S20 | The backlog view drops cost rows: only a step cell exactly T<n> counts, so "T<n> review", "T<n> fix" and "T<n> re-review" rows are ignored and a task'... |
| agent-world:S20-D2 | Ledger cost, tokens and measures | fix to close agent-world:S20 (SKILL.md pass) | The ledger's "tokens" is each agent's final context size, not usage (agent-world:S31 T7: 567,679 summed over six passes against about 7.86 million in the transcri... |
| agent-world:S20-D3 | View look, navigation, panes | fix to close agent-world:S20 | The task pane (agent-world:S31/T12 and T5 as seen) has a poor right-hand side: the brief text renders as a long raw plan excerpt, wide lines and boxed links with ... |
| agent-world:S20-D4 | View look, navigation, panes | fix to close agent-world:S20 | The pane sections lack harmony: label sizes, spacing, rules, boxes and tables follow no shared rhythm, so the elements do not read as one design; the ... |
| agent-world:S20-D5 | View look, navigation, panes | fix to close agent-world:S20 | A step's Changed section lists every file (agent-world:S31: 132 files, 105 rows with markers) and takes most of the pane's height; suggested: the totals first and... |
| agent-world:S20-D6 | View look, navigation, panes | fix to close agent-world:S20 | History is a stack of boxed one-line cards, some wrapping to several lines (agent-world:S31: 40 cards, with rulings repeated in full from the item); suggested: a ... |
| agent-world:S20-D7 | View look, navigation, panes | fix to close agent-world:S20 | Navigation: a link opened from a pane (a parent document, a plan, a ledger file) has no way back to the node it came from, and other UX problems the o... |
| agent-world:S20-D8 | View look, navigation, panes | fix to close agent-world:S20 | The line "summary row hidden: acceptance re-run failed" shows in every pane, so the owner sees no summary row anywhere (it is the §10.1 fail recorded ... |
| agent-world:S21-D1 | Early pipeline (agent-world:S17 to agent-world:S22) | dismiss: moot | No CLI test runs a warning through backlog-check: KNOWN_DUPLICATE_KEYS is empty, so only a unit test covers warnings (task 3/4 reviews). |
| agent-world:S21-D2 | Early pipeline (agent-world:S17 to agent-world:S22) | dismiss: moot | Two cousin groups can share a key, so one `known` entry would warn both (task 4 review); moot while the list is empty. |
| agent-world:S21-D3 | Early pipeline (agent-world:S17 to agent-world:S22) | keep open | agent-world:S18's closed item still carries the old "+1, +2" ruling with no pointer to agent-world:S21 (branch review minor 2). |
| agent-world:S22-D1 | Early pipeline (agent-world:S17 to agent-world:S22) | keep open | stepRung marks every step live, so a dropped step in an umbrella roll-up blocks `lowest`; the agent-world:S30/agent-world:S31 wiring must mark dropped steps (task 4 review) |
| agent-world:S22-D2 | Early pipeline (agent-world:S17 to agent-world:S22) | keep open | Task commits include some ledger files, while spec §5.8 commits the ledger at close-out (branch review minor 1). |
| agent-world:S22-D3 | Early pipeline (agent-world:S17 to agent-world:S22) | keep open | `Task N: superseded by T9` (unknown target form) is ignored silently rather than counted unreadable; it stays live, so never reads as a pass (branch r... |
| agent-world:S22-D4 | Early pipeline (agent-world:S17 to agent-world:S22) | keep open | agent-world:S21's ledger cost rows say "task 1", so that ledger has no readable cost (planner note; old-ledger rule keeps the reader as is). |
| agent-world:S23-D3 | Ledger cost, tokens and measures | keep open | branch-fix-1: agent-quality counts (concerns, fault: context) are step totals, not per task as spec 10.1 phrases it |
| agent-world:S23-D4 | Ledger cost, tokens and measures | keep open | branch-fix-1: --json with --evidence is an extra usage error not named in the plan |
| agent-world:S23-D5 | Ledger cost, tokens and measures | keep open | branch-fix-1: Task 7 did not compare gap>1h re-write events with the cache study (noted in zero-logged.json) |
| agent-world:S23-D6 | Ledger cost, tokens and measures | keep open | task-1: buckets '1' and '4+' (and the 3/4 boundary) are not exercised by any test |
| agent-world:S23-D7 | Ledger cost, tokens and measures | keep open | task-1: at a window edge an in-window virtual entry credited to an out-of-window REPL counts in innerCalls but not in any bucket |
| agent-world:S23-D8 | Ledger cost, tokens and measures | keep open | task-1: assistant entries lacking both message.id and uuid merge into a single turn keyed undefined (inherited from cost.mjs) |
| agent-world:S23-D9 | Ledger cost, tokens and measures | keep open | task-2: no test pins the exact 2000-token threshold edge (lost = 2000 not counted, 2001 counted); the 1,500 case only shows the threshold exists. |
| agent-world:S23-D10 | Ledger cost, tokens and measures | keep open | task-3: 1. The interface goes beyond the brief: zeroLogged takes an optional window, and each byType entry has extra sum fields (actions, innerCalls, ... |
| agent-world:S23-D11 | Ledger cost, tokens and measures | dismiss: duplicate | task-3: zeroLogged's optional window and rollUp's extra sum fields (actions, innerCalls, directCalls, scripts) go beyond the brief's interface; harmle... |
| agent-world:S23-D12 | Ledger cost, tokens and measures | keep open | task-3: the fixture's version is in agent-plan1.jsonl, not in meta.json as the brief worded it; consistent with the sess-a fixtures and the parser |
| agent-world:S23-D13 | Ledger cost, tokens and measures | keep open | task-3: a zero-turn type gets turnsPerAgent 0 (denominator is files), not null; documented in a test and a comment |
| agent-world:S23-D14 | Ledger cost, tokens and measures | keep open | task-4: byKind[r.kind]++ would yield NaN if readAttempts ever returned an unlisted kind (it appears to validate kinds). |
| agent-world:S23-D15 | Ledger cost, tokens and measures | keep open | task-5: window line transcripts count includes planner files though planner is not listed (reported by implementer) |
| agent-world:S23-D16 | Ledger cost, tokens and measures | dismiss: duplicate | task-5: --json with --evidence is an extra usage error not in the spec |
| agent-world:S23-D17 | Ledger cost, tokens and measures | dismiss: process note | task-6: Evidence-line wording is paraphrased from the brief's template, with no literal "- <date> —" form. This is deliberate, to avoid the backticked... |
| agent-world:S23-D19 | Ledger cost, tokens and measures | dismiss: duplicate | task-7: gap>1h events (41) were not compared with the cache study although the brief asked for it; the note in zero-logged.json says so. |
| agent-world:S24-D1 | Agent and skill text (agent-world:S24) | keep open | branch: SKILL.md Hard checks names "(Task 5)", a plan task number leaked into skill text |
| agent-world:S24-D6 | Agent and skill text (agent-world:S24) | keep open | branch: Fix waves paragraph and extended items 1 and 3 are unwrapped, unlike the rest of section 4 |
| agent-world:S24-D7 | Agent and skill text (agent-world:S24) | keep open | branch: test file has a stray blank line between imports and calls ledgerMeasures twice in one assertion |
| agent-world:S24-D8 | Agent and skill text (agent-world:S24) | keep open | task-1: fill() runs the generic <...> replacement after the specific ones, so the "<what was built, in the plan's terms>" placeholders all become "wor... |
| agent-world:S24-D10 | Agent and skill text (agent-world:S24) | keep open | task-2: example-finding test calls ledgerMeasures twice |
| agent-world:S24-D11 | Agent and skill text (agent-world:S24) | dismiss: process note | task-2: red run not observed |
| agent-world:S24-D12 | Agent and skill text (agent-world:S24) | keep open | task-3: the "important" assertion only checks the word appears in the paragraph, not that it sits beside safe: and open: |
| agent-world:S24-D13 | Agent and skill text (agent-world:S24) | keep open | task-4: item 3 first line in SKILL.md is now far over the wrapped line width (unwrapped replacement). |
| agent-world:S24-D14 | Agent and skill text (agent-world:S24) | keep open | task-5: SKILL.md item 1 has one over-long line (the reflow stops short of the 80-column wrap used elsewhere). |
| agent-world:S24-D15 | Agent and skill text (agent-world:S24) | keep open | task-5: Attempts paragraph says "the cap fallback, below" but the cap fallback is not described below it yet. |
| agent-world:S24-D16 | Agent and skill text (agent-world:S24) | keep open | task-7: The test checks 'not a unit' but not 'never a node'. The brief allows either. |
| agent-world:S25-D1 | Deferred-records tools | dismiss: process note | task-1: red run not test-first (module written before tests; red run failed on import) |
| agent-world:S25-D2 | Deferred-records tools | keep open | task-1: " - from:x" (no space after colon) is reported as "unknown key: from", a misleading message |
| agent-world:S25-D3 | Deferred-records tools | keep open | task-1: "## Deferred" header matched after trimEnd, looser than the grammar's "exactly" |
| agent-world:S25-D4 | Deferred-records tools | keep open | task-2: a duplicate id within one item names the same file twice in the deferred-id message |
| agent-world:S25-D5 | Deferred-records tools | keep open | task-2: deferredFindings' catch-all emits an unspecified id 'deferred' finding; loadRecords in main sits outside any try |
| agent-world:S25-D6 | Deferred-records tools | keep open | task-3: groupRecords sorts keys with raw < comparison (code-unit order); deterministic but undocumented |
| agent-world:S25-D7 | Deferred-records tools | keep open | task-4: planFiles ignores absolute paths (backtickPaths drops them), so a plan that writes absolute paths in Files meets no record by path |
| agent-world:S25-D8 | Deferred-records tools | keep open | task-4: planFiles reads step-line paths when no `**` line follows `**Files:**` (as the brief specifies) |
| agent-world:S25-D9 | Deferred-records tools | keep open | task-4: no never-throws test for planFiles, planSections or checkPlanDeferred; checkPlanDeferred would throw on a null record entry |
| agent-world:S25-D10 | Deferred-records tools | fix to close agent-world:S20 (SKILL.md pass) | task-5: section 6 allows `§` touches on an item with no `spec:`, which backlog-check rejects |
| agent-world:S25-D11 | Deferred-records tools | fix to close agent-world:S20 (SKILL.md pass) | task-5: section 6 does not require repo-relative `touches:` paths, so a bare filename parses but never matches |
| agent-world:S25-D12 | Deferred-records tools | fix to close agent-world:S20 (SKILL.md pass) | task-5: section 6 gives no fallback for a finding with no path or section |
| agent-world:S25-D13 | Deferred-records tools | keep open | task-5: the text test accepts `taken` and `left` as substrings of almost any prose |
| agent-world:S25-D14 | Deferred-records tools | fix to close agent-world:S20 (SKILL.md pass) | task-5: section 6's merge sentence does not say a list marker or a trailing `— check:` tag is ignored, so a repeat of a minor written without a `MINOR... |
| agent-world:S25-D17 | Deferred-records tools | keep open | task-6: two weak pins in the planner text test (`## Deferred` is satisfied by `## Deferred records`; path matching pinned only by the word `directory`... |
| agent-world:S25-D18 | Deferred-records tools | keep open | task-7: test gaps (no id gap fixture, no two-items-one-ledger or unholdable-path case, no S1/S10 prefix case in the CLI test) |
| agent-world:S25-D19 | Deferred-records tools | keep open | task-7: the back-fill CLI accepts a following flag as the value of `--report` or `--root` |
| agent-world:S25-D20 | Deferred-records tools | keep open | task-7: the back-fill CLI writes items before the report, so an unwritable report path exits 1 with items already changed |
| agent-world:S25-D21 | Deferred-records tools | keep open | task-7: `planBackfill` ignores an item's deferred-format problems, so a later `--write` could duplicate a record or reuse its id |
| agent-world:S25-D22 | Deferred-records tools | dismiss: ledger document | task-8: backfill-report.md cites agent-world:S25's own ledger at lines that have since moved |
| agent-world:S25-D23 | Deferred-records tools | keep open | branch-fix-1: the back-fill's `isMinorLine` strips only `- `, so a numbered "Ruling" line naming a deferred minor would be selected by rule (b) |
| agent-world:S25-D24 | Deferred-records tools | fix to close agent-world:S20 | branch-fix-1: agent-world:S13's seven new records touch `unknown`, so a plan changing `crates/report` or `draw_stock` is not asked about them |
| agent-world:S26-D1 | Lanes | keep open | task-2: `step-lanes-text.test.mjs` has a test titled "section 2 ends with the Lanes paragraph" that only asserts presence, and its `names the pair` as... |
| agent-world:S26-D2 | View look, navigation, panes | keep open | task-2: `backlog-view-rules.test.mjs:185` failed once when its no-writes snapshot caught a transient `.git/objects/maintenance.lock` |
| agent-world:S26-D3 | Lanes | keep open | task-3: `step-lanes-text.test.mjs` asserts `once`, which "twice at once" already meets, so the once-per-machine sentence is unpinned |
| agent-world:S26-D4 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | task-3: SKILL.md lets a failure unrelated to memory record `builds: serialized` for the machine for good |
| agent-world:S26-D5 | Lanes | keep open | task-3: `step-lanes-text.test.mjs` refuses the word `peak` anywhere in the **Lanes.** paragraph, so a later true sentence quoting spec §8.5 would fail... |
| agent-world:S26-D6 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | task-4: SKILL.md section 1 item 2 puts the second-lane clause inside the parenthesis about ancestors, and the line is not rewrapped |
| agent-world:S26-D7 | Lanes | keep open | task-4: `step-lanes-text.test.mjs` checks only `stop` in the section 2 lane sentence, not `for the owner` or `before any task` |
| agent-world:S26-D8 | Lanes | keep open | task-5: `step-lanes-text.test.mjs` order chain matches `merge` and `main` in the trigger sentence, so it does not prove step (1) merges `main` |
| agent-world:S26-D9 | Lanes | keep open | task-6: `step-lanes-text.test.mjs` slices **Lanes.** from section 2 item 5's mention, so older text meets the `economy`/`first`, `together` and `catch... |
| agent-world:S26-D10 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | branch: SKILL.md 2.1 says every agent works only in the lane worktree, but the build-measurement implementer also runs in `.worktrees/lanes-measure`, ... |
| agent-world:S26-D11 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | branch: section 4 has no pointer to the **Lanes.** measurement or to reading the `builds:` line, so an orchestrator running section 4 alone misses bot... |
| agent-world:S26-D12 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | branch-fix-1: catch-up step (5) sends the catch-up reviewer's findings through section 4's fix loop, but **Spawn and wait.** caps a catch-up fix round... |
| agent-world:S26-D13 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | branch-fix-1: catch-up step (3) says "commit the merge" after `git merge --no-ff --no-commit main` but names no message for that merge commit |
| agent-world:S26-D14 | Lanes | fix to close agent-world:S20 (SKILL.md pass) | branch-fix-1: the **Lanes.** passage on stops presented together reads "the sibling lane's `progress.md`" without saying that file is in the sibling's... |
| agent-world:S27-D1 | Hooks and settings | keep open | `function name { …; }` (no parentheses) still lets cargo through in a run worktree, and `builtin builtin cd` allows; neither is named in the module he... |
| agent-world:S27-D2 | Hooks and settings | keep open | task briefs omit the plan Context sections that a task's Interfaces line names, so implementers re-read them from the plan |
| agent-world:S27-D3 | Hooks and settings | keep open | the rulings rows (nested `.worktrees/<x>`, sibling prefix, relative marker, `CARGO_TARGET_DIR`) are tested in cargo-gate.test.mjs but not through the ... |
| agent-world:S27-D4 | Hooks and settings | keep open | unused `tmp` parameter of `run()` in the read-log tests; read-log.sh falls back to the payload `cwd` when `CLAUDE_PROJECT_DIR` is unset, untested and ... |
| agent-world:S27-D6 | Ledger cost, tokens and measures | keep open | `orchestrator-measures.mjs` still spreads arrays into Math.min/Math.max in stepStart and ctxMin/ctxMax; agent-world:S32-D8's text does not name them and the step ... |
| agent-world:S27-D7 | Ledger cost, tokens and measures | keep open | step-measures-cli tests without `--reads` read the live main-checkout log (not hermetic), and the `--match` reads test only proves the not-recorded ca... |
| agent-world:S27-D8 | Hooks and settings | owner | the proposed search gate lets `find` through after a pipe (`ls \| find .`), and its header lists fewer skipped keywords than the code |
| agent-world:S27-D9 | Hooks and settings | owner | d9-graph-exclusion.md cites two strings lines one off and leaves `.claude-worktrees` out of its range; d9-owner-change.md gives no concrete index_repo... |
| agent-world:S27-D10 | Hooks and settings | owner | the committed autoMode string "pushing and merging to main are the owner's call" reads stricter than CLAUDE.md, where /step merges after review |
| agent-world:S27-D11 | Hooks and settings | owner | part 2 of owner/automode-move.diff has no context lines (target file unknown); the owner adds the block by hand after the other project's last key and... |
| agent-world:S28-D1 | Read ahead and context packs | keep open | §5.5 found-gap bullet in the spec runs to about 105 columns where the rest wraps near 76 |
| agent-world:S28-D2 | Read ahead and context packs | keep open | the new test file imports step-unit-text.test.mjs, so its 23 tests run twice in every full check |
| agent-world:S28-D4 | Read ahead and context packs | keep open | spec §8.3 does not itself state that `discarded` wins over `stale`, which SKILL.md's Attempts text now states |
| agent-world:S28-D5 | Read ahead and context packs | keep open | the ledgerMeasures test renumbers rows with `fill(row).replace('T3', …)`, which depends on how `fill` numbers a row |
| agent-world:S28-D6 | Read ahead and context packs | fix to close agent-world:S20 (SKILL.md pass) | the Amendment paragraph spawns the planner first and checks at the end whether amend names a complete task, so one spawn can be wasted |
| agent-world:S28-D7 | Read ahead and context packs | fix to close agent-world:S20 (SKILL.md pass) | the plan's History form uses <n> for both the plan revision and the task number |
| agent-world:S28-D8 | Read ahead and context packs | keep open | the spec's unnumbered `## Not work` heading ends §13's paste and is never listed in a pack, so a child planner cannot see that a scope boundary exists |
| agent-world:S28-D9 | Read ahead and context packs | keep open | `specHeadings` in context-pack.mjs accepts fewer sub-heading forms than split-rules.mjs `specSections` (`### 8.2.1 x`, `### 8.2: x`); none in the live... |
| agent-world:S28-D10 | Read ahead and context packs | keep open | `buildContextPack` has a third reason form `pack not built: <message>` the interface does not name |
| agent-world:S28-D11 | Read ahead and context packs | fix to close agent-world:S20 (SKILL.md pass) | a pack written at 2.3 stays uncommitted in the worktree when the child's planner returns `stale` or `split:` |
| agent-world:S28-D12 | Read ahead and context packs | keep open | the CLI counts sections by counting § on the pack's second line, tying the count to the lib's output format |
| agent-world:S28-D13 | Read ahead and context packs | keep open | with no `spec:` on the item or its parent the CLI exits 2 with "unreadable spec: (no spec:)" instead of a lib placeholder |
| agent-world:S29-D1 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | no test places a `**Stages:**` line after the first `## ` heading outside a fence, so the `inHeader` cutoff is unpinned |
| agent-world:S29-D2 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | a one-word rule name gives the message "has 1 words" (grammar), `checkSpecRules` |
| agent-world:S29-D3 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | a headerless Rule trace table puts its first data row in the header slot, so `planTrace` drops it from `rows` |
| agent-world:S29-D4 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | two `- none` lines in Readings give two "stands alone" problems whose wording reads oddly |
| agent-world:S29-D5 | Rules (agent-world:S29, agent-world:S30 sources) | dismiss: process note | the implementer summary's `differs:` line omitted the commit subject difference; reviewer corrected it |
| agent-world:S29-D6 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | the compat test has no negative control of its own for the `- ✗ <id> ` filter prefix |
| agent-world:S29-D7 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | `.claude/rules/spec-rules.md` never states that a live rule has exactly one `Says` line, though `checkSpecRules` requires it |
| agent-world:S29-D8 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | the drift scan in `planner-checks-text.test.mjs` skips `.add(` method calls (lookbehind) where the plan's literal rule would stop on them; summary `di... |
| agent-world:S29-D9 | Rules (agent-world:S29, agent-world:S30 sources) | keep open | `fill` in `rules-text.test.mjs` is a local copy of `step-unit-text.test.mjs`'s, so the two can drift |
| agent-world:S29-D10 | Rules (agent-world:S29, agent-world:S30 sources) | dismiss: process note | the commit subjects of tasks 1 to 9 follow the spawn prompts, not each task's Step 5 text |
| agent-world:S30-D1 | View look, navigation, panes | keep open | unused `appendFileSync` import in `.claude/tools/tests/backlog-view-rules.test.mjs:4`; the task-4 carried minor said T7 would remove it and it did not |
| agent-world:S30-D2 | View look, navigation, panes | keep open | header comment at `.claude/tools/lib/rules-pane.mjs:17` documents `rulesTab(data, index, found)` while the function at :102 takes `data` only (tests s... |
| agent-world:S30-D3 | View look, navigation, panes | keep open | task-5: `ruleFindings` `untag` fallback (rule tag not at the end of the text) has no test |
| agent-world:S30-D4 | View look, navigation, panes | keep open | task-5: `rulePane` returns `null` for the whole pane when one clause is `null`, instead of skipping that clause (`stepRules` cannot produce one) |
| agent-world:S30-D5 | View look, navigation, panes | keep open | task-6: `traceTab` `sectionOf` map keeps only the last section if a rule id were in two groups (`stepRules` does not produce this for valid specs) |
| agent-world:S30-D6 | View look, navigation, panes | keep open | task-8: rule rows reuse `.row` so a retired title can be struck, which gives them the tree row hover and a pointer cursor though a click does nothing |
| agent-world:S30-D7 | View look, navigation, panes | keep open | task-8: the tree `rules` badge type has no CSS colour (added by T2, not styled by T8) |
| agent-world:S30-D8 | View look, navigation, panes | keep open | task-2: `view-rules.mjs` gives a group id `<step>/rules/null` for a rules block outside any numbered section and a duplicate group id for two blocks i... |
| agent-world:S31-D1 | Review and record readers | keep open | readReview leaves verdicts written in headings, mid-line or on the next line as null (fails safe) |
| agent-world:S31-D2 | Review and record readers | keep open | a none line that is not a bullet sets the severity of later bullets, and a mixed or trailing-label none line can read as a critical finding |
| agent-world:S31-D3 | Review and record readers | keep open | an empty pinned value followed by a numbered list at column 0 reads none |
| agent-world:S31-D4 | Review and record readers | keep open | read stays true when a later re-review adds findings outside a new Findings block, so those findings are missed unmarked |
| agent-world:S31-D5 | View look, navigation, panes | keep open | the view-tree-unit test titled as checking that roots and nodes are unchanged does not compare them (existing tests cover it) |
| agent-world:S31-D7 | View look, navigation, panes | keep open | the plan's Step 1 expects nothing overridden on the old fixture while its rule passes every carried minor through for a step, so an old step shows ope... |
| agent-world:S31-D8 | View look, navigation, panes | keep open | fix entries in historyOf carry a source without line: null, unlike every other source kind |
| agent-world:S31-D9 | View look, navigation, panes | keep open | the plan's fixLines interface leaves out the commits input its date needs |
| agent-world:S31-D10 | View look, navigation, panes | keep open | the pane's numstat memo lasts as long as the server, so a main..<head> range goes stale when main moves and a failed git call stays cached |
| agent-world:S31-D11 | Review and record readers | keep open | a task whose base is the merge's first parent reads Changed not recorded because commitsBetween needs the base inside the step log (also --pane agent-world:S31 ru... |
| agent-world:S31-D12 | Review and record readers | keep open | taskRanges does not accept a quoted base sha as agent-world:S14's ledger writes it, so those tasks read Changed not recorded |
| agent-world:S31-D13 | View look, navigation, panes | keep open | the page tests only read app.js and style.css as text; nothing renders the page or opens it in a browser |
| agent-world:S31-D14 | View look, navigation, panes | keep open | an open record can drop out of the Deferred node with no error badge (groupKeys throws, a repeated id, loadRecords throws and reads []), and the pane ... |
| agent-world:S31-D15 | View look, navigation, panes | keep open | routes.mjs has no automated test for the record pane, the group pane or the record/group dispatch |
| agent-world:S31-D16 | View look, navigation, panes | keep open | the plan says to write each task block from its report alone, but agent-world:S19's reports ("inserted the block") hold neither what the text does nor what a revi... |
| agent-world:S31-D17 | View look, navigation, panes | keep open | the plan spawns the answerer as the reviewer agent type, whose system prompt carries agent-world:S19's own text that answers Q3 and Q4; a neutral agent type close... |
| agent-world:S31-D18 | View look, navigation, panes | keep open | the pane shows only a task's last ## Summary, so a task the fix wave touched shows the after-fix block whose did: line points at "as in agent-world:S19/Tn" text t... |
| agent-world:S31-D19 | View look, navigation, panes | fix to close agent-world:S20 | every safe row reads "hard: not run" although each agent-world:S19 review ran the full check at exit 0 (agent-world:S19 reviews carry no full check line the reader recognises... |
| agent-world:S31-D20 | View look, navigation, panes | fix to close agent-world:S20 | the pane shows agent-world:S19's SKILL.md:149-150 minor as still open though fix wave d60f571 fixed it (a carried minor is never closed by a later fix) |
| agent-world:S31-D21 | View look, navigation, panes | dismiss: ledger document | the with-siblings brief is labelled Brief B in the report and in m5-key.md's first line but is Brief A for Task 5; M5 is not blind because the Sibling... |
| agent-world:S31-D22 | View look, navigation, panes | keep open | git.mjs sets a 64 MiB maxBuffer on its numstat read that Task 3 does not name and no test pins; going over it fails safe (Changed reads not recorded) |
| agent-world:S31-D23 | View look, navigation, panes | fix to close agent-world:S20 | the summary row is hidden (SUMMARY_ROW false) because the agent-world:S19 acceptance re-run failed §10.1 (M1 6.5 of 10, M2 fail); fix the last-summary-only displa... |
| agent-world:S32-D1 | Ledger cost, tokens and measures | keep open | untested definition clauses in the orchestrator measures: the synthetic-model exclusion, owner text parts and the tool_result exclusion, compaction ti... |
| agent-world:S32-D2 | Ledger cost, tokens and measures | keep open | orchestrator turns carry serverTool and ownChars beyond the plan's interface |
| agent-world:S32-D3 | Ledger cost, tokens and measures | keep open | entries tied on first and last in-window turn keep the passed order, against the Interfaces' "does not depend on the order passed" |
| agent-world:S32-D4 | Ledger cost, tokens and measures | keep open | after a counted predecessor, a compaction or items between it and the entry's window start are neither flagged nor subtracted; reached only if two fil... |
| agent-world:S32-D5 | Ledger cost, tokens and measures | fix to close agent-world:S20 | stepTokens undercounts the two 2026-11-23 ledgers, whose cost tables hold prose between rows |
| agent-world:S32-D6 | Ledger cost, tokens and measures | fix to close agent-world:S20 | COST_HEADER in ledger-measures duplicates HEADER in view-ledger |
| agent-world:S32-D7 | Ledger cost, tokens and measures | keep open | the returns definition misses a notification that arrives as a user entry (counted as owner text; 1 of 15 on agent-world:S25), and advisor calls count a block tha... |
| agent-world:S32-D9 | Orchestrator, spawn-wait, resume | dismiss: ledger document | s25-baseline.md omits a sixth advisor pass in a turn the window drops at --to |
| agent-world:S32-D10 | Orchestrator, spawn-wait, resume | keep open | spawn-wait treats a marker as present by name and existence only, so a reused marker name ends a wait at once (Task 5 names a fresh marker per spawn) |
| agent-world:S32-D11 | Orchestrator, spawn-wait, resume | keep open | spawn-wait gives an empty first word for a marker read while still empty |
| agent-world:S32-D12 | Orchestrator, spawn-wait, resume | fix to close agent-world:S20 (SKILL.md pass) | the Spawn and wait rule stops only a marker name whose file exists; a spawn that never wrote its marker leaves its name free (stricter: never reuse a ... |
| agent-world:S32-D13 | Orchestrator, spawn-wait, resume | keep open | step-orchestrator-text.test.mjs copies fill from step-unit-text.test.mjs instead of importing it |
| agent-world:S32-D18 | Orchestrator, spawn-wait, resume | keep open | no test that a -T1- marker does not match -T10-; parseArgs in step-resume takes a following flag as a value (exit 2 comes later) |
| agent-world:S32-D19 | Orchestrator, spawn-wait, resume | fix to close agent-world:S20 (SKILL.md pass) | whether reading a file counts as printing it is left to judgement in the Resume and printing paragraph |
| agent-world:S32-D20 | Ledger cost, tokens and measures | keep open | the section 8 test pins main as a bare substring; pin on `main` |
| agent-world:S32-D21 | Orchestrator, spawn-wait, resume | close as fixed | the spec still calls the pane a design at lines 491, 679, 858 and under the 7.2 heading; agent-world:S31 reconciles them |
| agent-world:S32-D22 | Orchestrator, spawn-wait, resume | fix to close agent-world:S20 (SKILL.md pass) | branch fix wave 1 re-review: the exit-3 re-run keeps the first --since only if the orchestrator keeps it in a variable; the text asks for the Agent re... |
| agent-world:S32-D23 | Orchestrator, spawn-wait, resume | fix to close agent-world:S20 (SKILL.md pass) | branch fix wave 1 re-review: stat -c %Y truncates to whole seconds, so --since can sit up to 1 s before the earlier marker (adding 1000 ms would avoid... |
