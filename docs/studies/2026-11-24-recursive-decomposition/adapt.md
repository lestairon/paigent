# Study: ADaPT and recursive decomposition, compared with /step

Date: 2026-11-24. Status: under study. This is an idea being studied, not a decision.

Paper: Prasad et al., "ADaPT: As-Needed Decomposition and Planning with Language Models", arXiv 2311.05772v2. The Read tool could not render the PDF (no poppler), so the text was extracted with pdfminer. The figures were not rendered: figure claims below come from the paper's text and captions only. The Appendix G prompts were only skimmed. Section, table and figure numbers are the paper's.

## The question

The owner noticed one pattern at every level: idea → step → part → task → command → model turn. The same four problems come back at each level: size, order and dependencies, checking, and merging. The owner added two more:

- **Presentation and memory load.** "Humans can keep in memory so much, and with the growing size and complexity of tasks, it could be hard to visualize or understand most of it."
- **Visibility of changes and history.** This must not cost task quality, or how information is organized for agents. "Both humans and agents can navigate through their own paths, while both are linked in goals, progress, etc."

This study asks what ADaPT says about all six problems, and what it would change in `/step`.

## 1. ADaPT in plain words

### The mechanism

- **Two LLM roles and a fixed controller (§3, Algorithm 1).**
  - The **executor** is a ReAct-style agent. It acts in the environment until it says "task completed" or "task failed", or until it hits an iteration budget (20, 15 and 20 steps for ALFWorld, WebShop and TextCraft; Appendix A).
  - The **planner** writes a short plan of 3 to 5 sub-tasks, plus a logic expression that joins them.
  - The **controller** is a plain recursive program, not an LLM.
- **Try first, split only on failure.** ADaPT(T, k) runs the executor on T. If the executor succeeds, it stops. If it fails, the planner splits T, and ADaPT(sub-task, k+1) runs on each sub-task. Decomposition happens only "as needed".
- **Depth limit.** If k > dmax, the call returns False. The paper uses dmax = 3 for ALFWorld and WebShop and dmax = 4 for TextCraft (§4.2). With dmax = 1, ADaPT is just the executor (ReAct).
- **AND / OR logic (§3.2, Appendix B).**
  - AND: the sub-tasks run in order, and all must succeed.
  - OR: the sub-tasks are alternatives, and the first success wins. An example is "look for the mug on the countertop OR in the cabinet".
  - A plan may mix AND and OR. A deterministic parser splits such an expression into levels that each use one operator (Appendix B). Fig. 8 shows the reverse for the Plan-and-Execute baseline: ADaPT's multi-level plans collapsed into one detailed plan.
  - There is no parallel branch and no merge step.
- **Failure does not trigger a re-plan of the parent.** A failed child returns False, and the parent's logic decides the result. Only OR gives a second chance.
- **What passes between calls (Appendix A).**
  - Only information from successful sub-tasks is passed on (for example, the last successful action, or the inventory).
  - On WebShop, past failed sub-tasks go to the planner, without reasons.
  - The executor never gets text feedback about earlier failures. The paper contrasts this with Reflexion.
- **Prompts are per dataset.** The executor gets hand-written demos of "atomic skills" (Table 5). The planner gets 2 to 6 hand-written decomposition examples.

### The success heuristic (§3.1, Appendix F)

The executor judges itself. It is told to print "task completed" or "task failed". Nothing outside checks a sub-task.

Fig. 12 compares this self-report with the real environment reward:
- On ALFWorld and TextCraft, it overestimates success a little.
- On WebShop, it is inflated by more than 30 points. ADaPT then stops early, when it should have split further.

### Results that matter

All results use GPT-3.5 unless noted. Each is a single run per LLM, because of cost (Appendix A).

| Claim | Number | Source |
|---|---|---|
| ALFWorld overall success | ADaPT 71.6; ReAct 43.3; Plan-and-Execute 43.3; Try Again 47.8; Reflexion 57.5 | Table 1 |
| ALFWorld "pick2", the most compositional task type | ADaPT 52.9; every baseline 11.8 or less | Table 1 |
| WebShop success | ADaPT 44; LATS 38; Reflexion 35; ReAct 32; Plan-and-Execute 17 | Table 2 |
| TextCraft success | ADaPT 52; Reflexion 32; Plan-and-Execute 27; ReAct 19 | Table 2 |
| Depth matters | success rises from dmax 1 to 2 to 3 on all three datasets; the text calls the 1 → 2 gain "significant" and says 2 → 3 also helps | Fig. 4, §6.1 |
| Depth used follows difficulty | recipe depth 2: success 26.9 → 78.2, mean depth used 1.9; recipe depth 3: success 1.8 → 38.7, depth used 2.8 | Table 3 |
| Weak executors gain most | atomic-skills-only executor: 3.3 → 41.7 | Fig. 5, §6.2 |
| Strong planner, weaker executor | executor alone 38.4 → 58.3 (GPT-3.5 for both); LLaMA-2 executor 20.4 → 43.3 with a GPT-3.5 planner | Table 4 |
| Not just more calls | ADaPT's LLM calls are about the same as Try Again and Reflexion | Fig. 7, §6.5 |
| A stronger executor narrows the gap | with Yao et al.'s task-specific executor, Plan-and-Execute reaches 63.4 against ReAct's 56.7; ADaPT reaches 79.8 | Table 6, Appendix C |

### The paper's stated limits

- **Self-evaluation.** The method depends on the executor's own success report. The Limitations section cites the known limits of LLM self-checking. For future work, it suggests external verifiers.
- **WebShop inflation.** The success heuristic is badly inflated there, by more than 30 points (Appendix F).
- **One run each.** Each LLM got one run, because of cost (Appendix A).
- Two further limits are not stated as such in the paper, but follow from its setup:
  - It was tested only on text games and a shopping site, where a failed attempt is cheap.
  - It needs hand-written atomic skills and planner examples for each dataset.

## 2. Mapping to our pipeline

### What matches

- **Planner and executor, kept apart.** `/step` has a planner on the strongest model and implementers on Sonnet or Opus by task. This matches Table 4: a stronger planner helps a weaker executor.
- **Decomposition into a small number of parts.** ADaPT asks for 3 to 5 sub-tasks. agent-world:S18 asks for parts of 5 to 10 tasks each (split spec §5).
- **AND order ≈ `Depends on`.** A split proposal's `**Depends on:**` lines play the role of ADaPT's AND. We have no OR: no part is ever "try this, or else that".
- **Recursion.** agent-world:S18 children are steps, and a child can be split again. `/step` §7 walks up through parents when closing, so the tree has no fixed depth. ADaPT is also recursive.

### What differs

- **We split by prediction; ADaPT splits on failure.**
  - agent-world:S18's rule (split spec §5) splits up front, by size, responsibility, dependency and economy code.
  - ADaPT argues that difficulty is hard to predict (§1, the mug example). It tries first.
  - Two results cut against simply copying it:
    - Table 6 shows that with a strong executor, a fixed plan does well.
    - Fig. 5 shows that the biggest gain is for a weak executor.
  - Our implementers are strong. First-pass clean was 24 of 27 review units in the last four ledgers (speculation study, M1). So "try, then split" at task level would rarely fire.
  - The cost of a failed try also differs:
    - An ADaPT try is a short text-game episode.
    - Ours is an implementer plus a reviewer, together often 80k to 200k tokens (speculation study, replay.md tier A tables).
    - At step level, the planner alone took 3,923 s of agent-world:S18's 5,335 s.
  - A failed whole-step try is too costly to make the default.
- **Our fix loop is closer to Reflexion than to ADaPT.**
  - A fix round retries the same task with feedback. ADaPT beat Reflexion by 14.1, 9 and 20 points (§5).
  - The match is only partial. Reflexion re-runs the whole trial on self-made feedback. Our fix round is local to one task, and its feedback comes from an outside reviewer.
- **Escalation vs decomposition.**
  - `/step` §4 moves a third fix round up one model tier.
  - ADaPT would instead split the task.
  - The paper does not test escalation, so it cannot say which is better.
- **The checker.**
  - ADaPT's check is a binary self-report.
  - Ours is a separate reviewer, the full test check, pinned-value comparison and, for economy code, the saboteur.
  - The paper's own limits section asks for exactly this kind of outside verifier. We are already past ADaPT here.

### What we have that ADaPT lacks

- **Review gates and merge.** Every task is reviewed, the branch is reviewed, and `main` only takes a checked tree. ADaPT has no merge: its sub-tasks act on one shared environment, one after another.
- **Human approval.** The owner approves split versions (`/step` 2.7 to 2.10), and rulings are recorded. ADaPT has no human at all.
- **Persistent records.** We keep the backlog items, `## Decisions`, `## Evidence`, ledgers, plan files and proposal versions. ADaPT keeps nothing beyond the run. It passes only a sliver of state between calls.
- **Parallel work.** We have pending lanes for split children (pending design §8). ADaPT is strictly sequential.

### Concrete places it could change ours (options, not decisions)

1. **"Split as needed" at the fix-round cap.**
   - Today a task past 3 fix rounds stops the step (`/step` §4.3).
   - Under ADaPT's rule, it would instead go back to the planner as a split candidate. The planner would turn it into 2 to 4 smaller tasks in the same plan, and the loop would go on.
   - Ledger evidence, from a text search of `progress.md` files on 2026-11-24 (not a full count):
     - Three tasks reached a third round: pipeline-commands T6 (when the cap was 5), contracts T22, and wake-fixes T4.
     - One went past three: wake-fixes T4 blocked on an owner choice, and after the owner's ruling it had a round 4. No split would have fixed that block.
   - So this would be a rare path. Its value is that a hard task is not a dead end.
   - Keep the stop for blocks that need the owner.
2. **A depth limit on re-splitting.**
   - Fig. 4 shows gains up to depth 3 (the text calls the step to depth 2 "significant"), and Table 3 shows the depth used tracks difficulty (1.9 to 2.8).
   - A cap of one as-needed re-split per task, and two levels of step-splitting below an idea, would match the paper's range.
   - Beyond that, stop and ask the owner. This is an option, not a measured bar.
3. **Keep the up-front split for steps.**
   - At step level a failed try costs a planner run and an owner review. So prediction (agent-world:S18 §5) stays.
   - ADaPT's idea fits the cheap levels: a task inside a plan, or a command inside a script. There, a failed try costs little.
   - This is a hybrid: predict where trying is costly, try first where it is cheap.
4. **OR plans for exploration.**
   - A plan could list alternatives for a risky task: "approach A; if the review fails on X, approach B".
   - Today the planner picks one approach. This would help only where the plan already names a known unknown.
5. **Success check.** Keep the reviewer verdict. ADaPT's own data (Fig. 12) shows that self-reports drift when "done" is a matter of degree. Our reviews deal with exactly those cases.
6. **What the failed attempt passes on.**
   - ADaPT passes only success state down. Failure notes go only to the planner, and only on WebShop.
   - For a split at the cap, the planner should get the review findings and the commits that passed, as the WebShop setup does.
   - The new tasks should start from the last commit that passed, not from scratch.

## 3. One unit at every level?

### What ADaPT supports

- ADaPT recurses one function, ADaPT(T, k). The executor, the planner and the success check are the same at every depth.
- So the paper supports **one unit type, with one interface, at every level**: a task text, a try, a check, and on failure a split with AND/OR.
- **Caveat.** The paper never tests levels whose workers differ in kind. Ours do: the owner and planner for ideas and steps, an implementer for tasks, the shell for commands. One shape fits all levels; one worker does not.

### What the unit would carry

The same id links both views. Most fields already exist somewhere. The proposal is to give them one shape at every level, not to add a new layer.

| For agents | For humans | Exists today as |
|---|---|---|
| Rules (When / Must / Never / Unless) | Short name; why, in one line | pending design §5.2 (rules with short names); item title; spec §1 Intent |
| Inputs: the excerpts and paths it needs | Status | plan `### Context`; item `status` |
| Success check: tests, the full check, the reviewer verdict | Whether it is safe (verdict, findings, economy touched) | reviews in the ledger; split spec §10 "What Claude changed, as a tree" (agreed as a later step; no design yet) |
| Parent, children, AND order (`Depends on`) | Where it sits in the tree | `parent:`, `split:`, `Depends on`; agent-world:S17 backlog view |
| What passed on from earlier tries | What changed (commits by area, files, lines) | ledger `progress.md`; split spec §10 tree (not built) |
| Retired rules, kept with a reason | History: versions, changed badges, dated decisions | pending design §5.2 (append-only ids); split spec §6.4 (`changed` badge from git history); `## Decisions`, `## Evidence` |

### The owner's two added problems

- **Presentation and memory load.**
  - ADaPT's evidence is about agents only. Shorter tries mean fewer distractors and less to track (§1; Fig. 9, where ReAct loses the plan in a long history).
  - The same logic plausibly holds for a human reader: one node, 3 to 5 children, a one-line why, details on demand. But that is our inference, not the paper's.
  - **For humans, ADaPT is silent.** Its one related figure, Fig. 8, collapses ADaPT's multi-level plans into one detailed plan, for the Plan-and-Execute baseline. That is the opposite of what a reader needs.
  - What we have that serves this:
    - collapsed groups with one-line summaries (pending design §6.2);
    - the flow and trace views (§6.3 and §6.4);
    - the agent-world:S17 tree.
- **Visibility of changes and history.**
  - **ADaPT is silent here too.** It keeps no record across runs, and within a run it passes only success state.
  - Ours, in place or designed:
    - append-only rule ids that are retired, never deleted (pending design §5.2);
    - proposal versions with `changed` badges (split spec §6.4);
    - dated `## Decisions` and `## Evidence`;
    - the "What Claude changed, as a tree" step (split spec §10, agreed as a later step, no design yet): why, then what changed, then whether it is safe, per task.
  - A recursive unit would make these the same at every level. "What changed" on a step would then be the roll-up of its parts and tasks, under the same id.
- **Not losing task quality.** The agent's path stays the plan and brief, with full excerpts. The human's path is a view over the same files (agent-world:S17 is read-only). Neither path replaces the other, and neither is summarized from the other's text.

## 4. Related papers, ranked for our problems

Labels:
- **Cited**: ADaPT cites it, and my note uses what ADaPT says about it.
- **Title only**: judged from the full title given, not read.
- **Name only, from memory**: only a short name or acronym was given, so the description is my memory of the paper and is not checked.

ADaPT cites only two of the sixteen. Two near-misses:
- ADaPT cites AgentBench (Liu 2023), not AgentBoard.
- It cites Stechly 2023 ("GPT-4 doesn't know it's wrong"), not the LLM-Modulo paper.

1. **LLMs Can't Plan, But Can Help Planning in LLM-Modulo Frameworks.** An LLM proposes and outside checkers verify. This is our planner-plus-reviewer design, and it answers ADaPT's self-check weakness. *Title only.*
2. **THREAD: Thinking Deeper with Recursive Spawning.** Recursive spawning of child threads is the closest title to "one unit at every level". *Title only.*
3. **Decomposed Prompting (Khot et al. 2023).** ADaPT says it extends DecomP's recursive, hierarchical decomposition, adding communication between modules and strategies for failure (§2). It is the direct ancestor of the mechanism. *Cited.*
4. **A Training-free LLM Framework with Interaction between Contextually Related Subtasks.** By its title, it is about what passes between related sub-tasks. That is ADaPT's weak point (success state only) and our "inputs" field. *Title only.*
5. **TDAG.** Dynamic task decomposition with generated sub-agents. That would fit a hybrid of up-front and as-needed splitting. *Name only, from memory.*
6. **Tools Fail: Detecting Silent Errors in Faulty Tools.** About catching a "done" that is wrong. That is the WebShop inflation problem at the command level. *Title only.*
7. **AgentBoard.** An evaluation board with progress-rate tracking. It could help with "linked in goals, progress", and with measurement (pending design §10). *Name only, from memory.* Not the AgentBench that ADaPT cites.
8. **Language Agent Tree Search (Zhou et al. 2023).** A search over whole trajectories. ADaPT beats it on WebShop, 44 to 38 (Table 2), and calls such methods complementary and costly in repeated whole-task trials (§2). Low fit, since our tries are expensive. *Cited.*
9. **AdaPlanner.** A planner that revises its plan from feedback. That would be an alternative to splitting at the cap: revise instead of decompose. *Name only, from memory.*
10. **Reflect before Act.** Reflection before acting could feed a planner's readings and risk notes. *Title only.*
11. **Least-to-Most prompting.** Solves the simplest sub-problems first, in order. This is an up-front split, close to what agent-world:S18 already does. *Title only.*
12. **Successive Prompting.** Asks one sub-question at a time. Similar to Least-to-Most. *Title only.*
13. **RAP (Reasoning via Planning).** Planning with a world model and tree search. Costly, and aimed at reasoning puzzles. *Name only, from memory.*
14. **OPEx.** An analysis of an agent's planner, executor and other parts. Could help decide which role gains most from a higher model tier. *Name only, from memory.*
15. **EPO.** A planner improved by optimization or training. If it needs training, it does not fit hosted models we cannot fine-tune. *Name only, from memory.*
16. **Trial and Error (ETO).** Learns from failed trajectories, which I recall as training-based. Same limit as EPO. *Name only, from memory.*

Suggested first downloads: LLM-Modulo, THREAD and Decomposed Prompting.

## Open points

- Before any build, check whether the split-at-cap path would ever have fired: count, across all ledgers, the tasks that reached the cap and why. The text search above is not a full count.
- How to measure "memory load" for the owner is not settled. ADaPT gives no method.
