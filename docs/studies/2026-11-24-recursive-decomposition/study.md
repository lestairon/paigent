# Study: one recursive unit at every level, from seven papers

Date: 2026-11-24. Status: under study. This is an idea being studied, not a decision.

Inputs: `adapt.md` (ADaPT, 2311.05772) and the six notes in `papers/`:
DecomP (2210.02406), LLM-Modulo (2402.01817), TDAG (2402.10178),
THREAD (2405.17402), Tools Fail (2406.19228), IFD (2503.23053). Every reader
extracted text with pypdf or pdfminer, so figures were seen as captions only.
The pending design is `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md`
("the spec" below).

Checks made for this study:
- The THREAD note had no final advisor check. I extracted 2405.17402 with
  pypdf and checked Tables 1, 7 and 8, §2.2, §5 and the Limitations. They
  match the note, with one correction (next bullet).
- THREAD Table 8 is not "a root prompt and a child prompt differ". It tests a
  task-general prompt, already split into a main-thread set and a child set,
  against task-specific prompting. Two things change at once. So Table 8 says
  only this: one general prompt pair held for GPT-3.5 (95.5, same as
  task-specific), and small models lost (Llama-3-8b 49.3, CodeLlama-7b 61.9)
  (2405.17402).
- Baselines differ between papers. ADaPT on ALFWorld with GPT-3.5 is 71.6 in
  its own paper (2311.05772) and 82.1 in THREAD's (2405.17402). ReAct on
  ALFWorld is 43.3 vs 53.7. IFD copies its baselines from other papers
  (2503.23053). So this study compares methods only inside one paper. It
  builds no league table across papers.
- The IFD note says the spec's catch-up (§8.4) is a rebase. The spec's §14
  overrides that: catch-up merges `main` into the lane. This study uses §14.

## The question

The owner sees the same problems at every level (idea → step → part → task →
command → model turn):

- P1 size;
- P2 order and dependencies;
- P3 checking and review gates;
- P4 merging parallel work;
- P5 presentation (humans hold little in memory, so show the right grain);
- P6 visibility of changes and history.

The owner's constraint: no loss of task quality, or of how information is
organized for agents. Humans and agents each walk their own path, linked by the
same goals and progress.

The candidate answer: one recursive unit at every level, with an agent view and
a human view of the same unit.

## 1. Papers against the problems

Words: **core** (the paper's main subject), **partial** (a real mechanism or
data, but narrow), **thin** (a side remark only), **silent** (nothing).

| Paper | P1 size | P2 order | P3 checking | P4 merging | P5 presentation | P6 history |
|---|---|---|---|---|---|---|
| ADaPT 2311.05772 | **core**: split only on failure, depth ≤ 3–4 | **partial**: AND / OR logic | **thin**: executor's self-report, inflated on WebShop | **silent**: sequential | **silent** for humans | **silent** |
| DecomP 2210.02406 | **core**: recurse to a base case a plain handler solves | **partial**: data flow by #n references | **thin**: a fixer handler (+17 / +14) | **thin**: concatenation only | **thin**: the program is a readable outline | **thin**: the Q/A trace |
| LLM-Modulo 2402.01817 | **thin**: HTN schemas are domain knowledge | **partial**: LLMs miss subgoal interactions; critics must check them | **core**: hard external critics gate every candidate | **silent** | **partial**: humans only at spec and critic sign-off | **silent** |
| TDAG 2402.10178 | **partial**: flat split, no size rule | **partial**: rewrite remaining subtasks after each result | **partial**: gated, weighted score ladder | **silent**: sequential | **thin**: tool docs rewritten per subtask | **thin**: partial scores show progress |
| THREAD 2405.17402 | **core**: model spawns children at run time, avg depth 3.6–5.8 | **partial**: next step chosen after each child returns | **silent**: parent reads the child's text | **silent**: async named, not tested | **partial** for agents (φ / ψ); **silent** for humans | **silent** |
| Tools Fail 2406.19228 | **silent** | **thin**: a bad upstream output poisons later ones | **core**: most failures are silent; detection is hard | **silent** | **thin**: a severity threshold | **thin**: attempt history helps the checker |
| IFD 2503.23053 | **partial**: about one page or paragraph per subtask | **partial**: dependencies found by asking finished siblings | **silent** | **silent**: sequential | **partial**: a short overview, detail on request | **partial**: trajectories kept and queryable |

Notes on the cells:
- ADaPT's checker overstated success by more than 30 points on WebShop (Fig. 12, 2311.05772).
- DecomP shows a single unrolled prompt collapses with length on list reversal, while recursion does not (Fig. 8, 2210.02406). The note flags the series order as inferred.
- LLM-Modulo: back-prompting with a sound critic reached 82% on Blocks World but about 10% on Mystery BW (§4, 2402.01817). A sound gate cannot rescue a generator that proposes nothing plausible.
- TDAG Table 4 runs without agent generation, so it isolates the update step: TextCraft 73.5 vs ADaPT 52.0, WebShop 45 vs 44 (2402.10178).
- THREAD: 95.5 vs ADaPT 82.1 on ALFWorld with GPT-3.5, inside its own Table 1 (2405.17402).
- Tools Fail: realistic fault detection reached only 60–70 F1 (Table 3, 2406.19228).
- IFD: overviews in place of goals cut failed queries from 14.4% to 3.4% (Table 4, 2503.23053). That measures query failures, not task accuracy.

The pattern: P1, P2 and P3 are well covered. P4 is silent everywhere: every
paper runs children in sequence. P5 for humans and P6 are close to silent.

## 2. Where the papers agree and disagree

### Agree

- **Recursion beats one long flat run.** DecomP (Fig. 8, 2210.02406) and
  ADaPT (Fig. 4, Table 3, 2311.05772) gain from depth. THREAD beats flat ReAct
  inside its own Table 1, 95.5 vs 53.7 with GPT-3.5 (2405.17402); its Table 7
  reports the depths used, 3.6 to 5.8 on average, but does not compare depths. ADaPT's depth used tracks difficulty: 1.9 at recipe depth 2, 2.8 at
  depth 3 (Table 3, 2311.05772).
- **One interface at every depth works.** ADaPT recurses one function
  (2311.05772). DecomP puts handlers, sub-decomposers and symbolic functions
  behind one interface (2210.02406). THREAD uses one few-shot prompt for every
  thread at every step (2405.17402). IFD is weaker support: one action pair
  works across two different tasks, not across depths (§5, 2503.23053).
- **Short contexts help.** THREAD finds fewer misread-feedback errors with
  shorter action runs (App. E, 2405.17402). ADaPT's ReAct loses the plan in a
  long history (Fig. 9, 2311.05772). TDAG notes extra context may raise
  hallucination (§5.3, 2402.10178).

### Disagree, and which side fits our setting

Our setting differs from every benchmark here. A step is long-lived code work.
A failed try costs an implementer plus a reviewer, often 80k to 200k tokens
(`adapt.md`). A step-level try costs a planner run and an owner review. The
owner approves splits. None of the papers costs a try, and none has a human.

1. **When to split: on failure, up front, or one step at a time.**
   - ADaPT tries first and splits only on failure (2311.05772).
   - DecomP fixes a schema up front but builds each program one step at a
     time (§3.3, 2210.02406).
   - TDAG splits up front, then rewrites the remaining subtasks after every
     result (Eq. 6, 2402.10178).
   - THREAD and IFD always split, and choose each next step after the last one
     returns (§5, 2405.17402; Eq. 2, 2503.23053).
   - Inside each paper, adapting beats a frozen plan. TDAG's fixed
     Plan-and-Execute scores below single-agent ReAct, 42.85 vs 43.02
     (Table 2, 2402.10178). ADaPT's Plan-and-Execute is 43.3 vs ADaPT 71.6
     (Table 1, 2311.05772).
   - **For us:** split steps up front, as agent-world:S18 does, because a failed whole-step
     try is too costly and the owner approves the split. Then adapt inside the
     split: rewrite later tasks or parts when a result comes back (TDAG), and
     re-specify a task on odd feedback (THREAD). Keep "split on failure" for
     the cheap levels, and for a task past the fix-round cap (`adapt.md`).
   - The clash with running ahead (spec §7) is smaller than the IFD and DecomP
     notes say. The preparer only reads. Task N+1 was already fixed by the
     plan. The real hook is §7.3: notes are already marked stale or discarded
     when task N's result changes things.

2. **Who verifies.**
   - ADaPT trusts the executor's self-report (§3.1, 2311.05772). THREAD lets
     the parent read the child's text (2405.17402). IFD checks nothing
     (2503.23053).
   - LLM-Modulo says only sound external critics give correctness, and
     self-critique did worse than baseline on graph colouring (§2.2,
     2402.01817). ADaPT's own limits ask for external verifiers (2311.05772).
   - Tools Fail adds that most failures are silent, and an LLM accept/reject
     check reaches only 60–70 F1 on realistic faults (Table 3, 2406.19228).
   - **For us:** the evidence favours external checks, which we already have
     (tests, the full check, a separate reviewer, the saboteur). Add the
     hard/soft split: a failing hard check always blocks, and a reviewer's
     pass never overrides it (2402.01817).

3. **How siblings share context.**
   - ADaPT passes only success state down (App. A, 2311.05772).
   - TDAG gives each subagent all earlier subtasks and results (Eq. 5,
     2402.10178).
   - THREAD passes the parent's last line plus named variables down, and only
     the child's final output up (§2.3, 2405.17402). Its Limitations say this
     thin context can lose what a child needs.
   - IFD shows later subtasks short overviews and lets them query a finished
     sibling's full record (2503.23053).
   - **For us:** IFD's pattern fits best: a short overview read first, the
     full record kept and reachable. It adds a layer beside the full brief; it
     does not thin the brief. THREAD's own limits warn against thinning
     (2405.17402).

4. **What to do after repeated failure: retry, escalate, or split.**
   - LLM-Modulo: back-prompting stalls when the generator cannot propose
     plausible candidates (Mystery BW, §4, 2402.01817).
   - THREAD re-specifies the child task (Fig. 7, 2405.17402). ADaPT splits it
     (2311.05772). Tools Fail names Refine (fix input) and Replace (swap the
     tool) (§5, 2406.19228).
   - **For us:** at the fix-round cap, offer re-specify or split beside the
     existing model escalation. None of the papers tests escalation, so they
     cannot rank it.

## 3. The recursive unit

### Fields

One unit type at every level: idea, step, part, task. Commands and model turns
stay inside the agent and keep their own traces; they appear only as counts.
The agent view and the human view are two readings of the same unit, joined by
its id. Most fields already exist under other names (`adapt.md` §3 maps them).

**Shared (both views read them):**
- `id`, stable and never reused (spec §5.2 already does this for rules).
- `parent`, and `children` with `depends on` edges (DAG, not tree:
  DecomP's shared handlers have several parents, 2210.02406).
- `kind` of worker: owner, planner, implementer, script (DecomP's handler
  kinds, 2210.02406).
- `status`, rolled up from children (see "not covered").
- `check`: a list of critics, each `hard` or `soft`, each with its runner
  (2402.01817).

**Agent view:**
- `why` and `rules` (spec §5.2 rule ids in scope).
- `inputs`: the full excerpts and paths, as plans carry today, plus named
  bindings every child must get (THREAD's variables, 2405.17402).
- `sibling overviews` to read first, with the full records reachable
  (2503.23053).
- `failure checklist` for its reviewer, from past real failures of this
  kind of unit (2406.19228; the checklist hurt strong models in Table 2,
  so it is optional and measured).
- `return block` (ψ): a short, fixed-form result the parent reads
  (2405.17402). The full report stays in the ledger.
- `attempt history`: tries, fix rounds, re-specifications, with the reason
  for each (2405.17402; App. C.2, 2406.19228).
- `fault` on a failed check: input, context or unit; and the recovery
  chosen: refine, replace, split, escalate (2406.19228).

**Human view:**
- `name` (two to five words) and `why` in one line.
- `overview`: what actually happened, written on every exit, failure
  included (2503.23053).
- `progress ladder`: gated levels, not pass/fail, e.g. builds → tests pass →
  review clean → merged (TDAG's gated score, 2402.10178).
- `safe?`: hard checks passed, open findings, economy touched.
- `changed`: what changed, rolled up from children; and a dated log of plan
  rewrites, with what changed in later siblings and why (TDAG's update,
  2402.10178).
- `decisions`: owner rulings, dated (exists as `## Decisions`).

### What each paper gives the unit

- ADaPT: one function at every depth; AND / OR children; a depth limit (2311.05772).
- DecomP: handler kind; input/output contract; a base-case rule; reuse across parents (2210.02406).
- LLM-Modulo: hard and soft critics; done means all hard critics pass; humans at spec and critic sign-off (2402.01817).
- TDAG: an update step after each child; a gated progress ladder (2402.10178).
- THREAD: return contract ψ; context selection φ with named bindings; re-specification on odd feedback (2405.17402).
- Tools Fail: failure checklist; severity threshold; fault source; refine or replace (2406.19228).
- IFD: overview on every exit; full record kept and queryable (2503.23053).

### What none of them covers

- **P5 for humans.** No paper tests a human reader. LLM-Modulo places humans
  only at spec and critic sign-off and warns against steering the inner loop
  (2402.01817). That supports a read-only human view. It says nothing about
  how to draw one. IFD's overview is the closest mechanism, and it was built
  for agents (2503.23053). The human-view fields above are our inference.
- **P6 history across runs.** No paper keeps a record past one run. None has
  versions, a change view or dated decisions. Our backlog, ledgers and
  proposal versions are already ahead of all seven.
- **P4 merging.** Every paper runs children one after another. THREAD names
  async threads but does not test them (§2.2, 2405.17402). Lanes and catch-up
  (spec §8, §14) have no literature support here, for or against.
- **Status roll-up.** No paper defines how a parent's status follows from its
  children's. ADaPT's AND / OR logic is the nearest (2311.05772).
- **Cost.** No paper costs its calls in tokens or time. ADaPT shows call
  counts are near its baselines (Fig. 7, 2311.05772). Our tries are far
  dearer than any of theirs.

### The owner's constraint

Every summary field (overview, return block, rolled-up changed) is added beside
the full brief and report. None replaces them. An agent still gets full
excerpts. A human reads overviews first and opens the record on demand. THREAD's
own limits are the reason: a thin context can drop what a child needs
(Limitations, 2405.17402).

## 4. Revisions to the pending spec

Ranked by value against cost. The spec's own limits hold: changes stay
additive (§3), and nothing edits the split rule or the proposal format until
agent-world:S9's split-pilot marks are recorded (§11). Rows marked "after agent-world:S9" wait for that.

| # | Section | Revision | Value | Cost | Source |
|---|---|---|---|---|---|
| 1 | §5.2 | Fix the R2 example. It says "rebase"; §14 says catch-up merges `main` into the lane. Rule examples get copied. | medium | trivial | spec §14 |
| 2 | §5.5 | A failing hard check always blocks; a reviewer's pass never overrides it. Tag each finding `hard` or `soft` beside `rule:`. Mostly writes down practice: the reviewer already runs the full check itself (`.claude/agents/reviewer.md`), but no text I found says a failing check overrides an `approved` verdict. The new part is the tag. | medium | low | 2402.01817 |
| 3 | §7.2, §7.3 | The implementer ends each task with a short overview block in its report: what was done and found, apart from the plan. Required on failure and on stop. The preparer for N+1 and the next implementer read it first. The reviewer checks it against the diff. A reviewer finding against the overview marks the prep notes `stale` under §7.3; the preparer's read is not gated, so running ahead (§7.1) still works. The full report stays. | high | low | 2503.23053, 2405.17402 |
| 4 | §10.1 | Record per step: fix rounds and re-specifications per task with reasons, fault source on each failed check (input / context / unit), and overview errors the reviewer found. | high | low | 2406.19228, 2405.17402 |
| 5 | new §15 | A unit pane in the backlog view for steps, parts and tasks: name, one-line why, overview, progress ladder, safe?, changed. Read-only, from existing files. Rolled-up overviews at each level, detail on open. | high | medium | 2503.23053, 2402.10178; P5 otherwise unsupported |
| 6 | §7.3 | Add an update check: when review N passes and its overview contradicts a later task's brief, the orchestrator flags it and the planner amends the brief before N+1 starts. A plan revision already discards prep notes. | medium | medium | 2402.10178 |
| 7 | outside the spec: a `/step` §4 text change; the fields live in new §15 | At the fix-round cap, the orchestrator may send the task back as re-specify or split, beside model escalation. Record the choice on the item's `## Decisions`, as §14 does for rulings, and in the ledger. Owner blocks still stop. | medium | medium | 2405.17402, 2311.05772, 2402.01817 |
| 8 | §8.4 | Catch-up gives each lane the other lane's overviews as input to its scoped reviewer. Lanes still never talk while running (no channel; IFD only queries finished work). | low–medium | low | 2503.23053 |
| 9 | §5.5 | An optional failure checklist in reviewer briefs for a unit kind, from past ledgers. Measured, since it hurt strong models in one table. | low | low | 2406.19228 |
| 10 | agent-world:S18 split §6.1 | Named bindings every child of a split receives; overviews of finished parts fed to the planner of the next part. **After agent-world:S9.** | medium | medium | 2405.17402, 2503.23053 |

New section, proposed as **§15 The unit view**: idea, step, part and task
share one set of fields (section 3 above), mapped to existing files. It adds
no new store. Each field is read from what exists today (item, plan, ledger,
git). New fields are only the overview and the return block. It holds the unit
pane of row 5 (read-only, in agent-world:S17's style), so it is work, not frame: one child
step builds it, after row 3 makes overviews exist. Under §5.1 a `## 15.`
heading is a coverage unit, so the split must cover it.

Not proposed:
- One-step-at-a-time planning for whole steps (THREAD, IFD). It conflicts with
  owner approval of splits and with lanes, and its evidence is from cheap
  tries (2405.17402, 2503.23053).
- Querying a sibling's trajectory by an LLM (IFD's interact). Answers are
  unchecked (2503.23053). Start with "read the overview, then the ledger".
- A skill library (TDAG). Skills are unverified (§4.2.2, 2402.10178).

## 5. What to try first

**Trial: overviews on one closed step, offline.** No paid run, no code change.

Setup:
1. Before any data, write a fixed list of ten questions about a closed
   step: what changed, why, what failed, what is unsafe, what a later step
   needs. The owner may add or swap questions before step 2.
2. For each task, a fresh agent writes a five-line overview from only what
   the implementer had at exit: its own report and its diff, with no review
   findings. This copies revision 3's writer, a self-report, which is the risk
   the papers warn about (Fig. 12, 2311.05772; §2.2, 2402.01817). It also
   writes a rolled-up overview for the step. It does not see the questions.
   It is still a fresh agent, not the real implementer, so M2 is a lower
   bound.
3. A second fresh agent answers the questions from overviews alone. A third
   answers from the full ledger. The owner reads the rolled-up overview and
   answers three of the questions without opening the ledger.
4. Use a step with a split if one is closed; otherwise agent-world:S19.

Marks, fixed here before it runs:
- **M1 coverage:** the share of the ten questions answered correctly from
  overviews alone, judged against the full-ledger answers. Reported. A proposed
  bar, not a mark: 7 of 10.
- **M2 overview errors:** claims in the overviews that the ledger or the diff
  contradicts. Counted. Any error in a "safe?" line is reported on its own.
- **M3 cost:** overview tokens as a share of the step's recorded tokens.
- **M4 owner:** time to answer the three questions, and the owner's own
  yes/no to "could I follow this step from this view?".
- **M5 agent quality (the constraint):** for two tasks, a fresh implementer
  brief written with sibling overviews added vs without. A reviewer, blind to
  which is which, lists missing or wrong context in each. Any loss in the
  overview version is a stop for revision 3.

If M1, M2 and M5 hold, build revision 3 and the §10.1 fields of revision 4
first, then revision 5. If M2 shows wrong overviews, the reviewer's check of
the overview becomes mandatory before the next implementer starts. The
preparer may still read it early; a failed check marks its notes `stale`
(§7.3).
