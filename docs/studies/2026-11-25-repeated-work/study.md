# Repeated work in the agent-world:S20 pipeline

Date: 2026-11-25. Status: under study. Nothing here is decided.

## Question

The owner asked where the agent-world:S20 pipeline does the same work twice. The design was
talked through, then specified, then split, then each child was planned again,
then each task was briefed, built and reviewed by fresh agents. Does each layer
re-derive what an earlier layer already had?

## Sources and caveats

- Subagent transcripts under `~/.claude/projects/-home-lestairon-projects-agent-world/e86b3b11-…/subagents/`.
  77 spawns for agent-world:S20 to agent-world:S25: 1 split planner, 5 child planners, 34 implementers
  (32 task, 2 fix), 33 task and re-review reviewers, 4 branch reviews.
- The orchestrator is the same session's main transcript.
- Plans: the four merged child plans on `main` and agent-world:S25's plan in its
  worktree. Ledgers: `.superpowers/sdd/2026-11-25-*/`.
- **agent-world:S25 is partial.** It was still running when measured (2 implementers, 1 review).
- Two token figures per agent. **Final context** is the size of the last
  turn; the owner's planner figures are this (agent-world:S21 126,924 to agent-world:S25 228,959).
  **Cache reads** is the sum, over every model turn, of the context read from
  cache. A long loop spends cache reads; the re-reading shows there.
- Agents batch tool calls inside REPL scripts, so model turns are few: 16 to
  41 per child planner, 5 to 13 per implementer, a median of 3 per reviewer.
- No prices. Token classes are kept apart per model. For intuition only (an
  assumption): a cache read costs about a tenth of a fresh input token.
- A read is the Read tool, `file()` in a REPL script, or cat/sed/head in
  Bash. `node <path>` is a run, not a read.
- "Cost of a read" below is an attribution: the cache writes of the turn after
  a call, times the model turns left. When one script read several files, the
  turn's writes are split across its calls and credited to any file named. So
  per-file figures (upstream reads especially) are upper bounds.

## 1. What each layer makes, and what it re-derives

| Layer | Makes | Re-derives from upstream |
|---|---|---|
| Conversation | the design, the rulings, studies | — |
| Spec (47 kB; one revision agent used 120k tokens) | the design as text | the conversation, written down once |
| Split planner (opus, 99,482 final, 1.24M cache reads, 18 turns) | 11 parts with outlines, 26.6 kB | reads the spec, SKILL.md and the tool code |
| Child planner (opus, 127k to 229k final, 1.4M to 6.0M cache reads) | a 34 to 67 kB plan: tasks, tests, excerpts | re-reads the spec, the split, SKILL.md, the last sibling plan, and the code |
| Task brief (script) | 2 to 4 kB cut from the plan | nothing new: every line of a sampled brief is a plan line; no model tokens |
| Implementer (23k to 67k final) | code, tests, a report | 15 of 34 also read from the plan file |
| Task reviewer (22k to 47k final) | a verdict file | the same diff and brief; 10 of 33 also read from the plan; 32% to 50% of the files it read were files its implementer had read |
| Branch review (opus, 52k to 72k final) | a verdict on the whole range | the plan (all 4 read it), the spec and every diff again |

**What the child plans contain.** Share of each plan's lines found verbatim upstream:

| Plan | Size | From spec | From split | From earlier child plans | From code the planner read | New |
|---|---|---|---|---|---|---|
| agent-world:S21 | 33.7 kB | 5% | 6% | 0% | 6% | 84% |
| agent-world:S22 | 53.4 kB | 9% | 1% | 2% | 25% | 63% |
| agent-world:S23 | 61.0 kB | 6% | 2% | 1% | 4% | 86% |
| agent-world:S24 | 60.4 kB | 14% | 0% | 4% | 12% | 69% |
| agent-world:S25 | 66.4 kB | 2% | 0% | 2% | 13% | 83% |

Exact matching misses paraphrase, and code on `main` has moved since, so
copying is a lower bound. Still, 63% to 86% of each plan is new work: tasks,
test cases, steps. **The repeat is in reading, not in writing.**

**Files read by several agents in one step** (reads; runs counted apart):

| Step | Most-read files |
|---|---|
| agent-world:S21 | its plan 8 agents; backlog-order.mjs 6; backlog-render.mjs 5; backlog-check.mjs 4 readers and 12 runners |
| agent-world:S22 | its plan 9; view-ledger.mjs 8; ledger-blocks.mjs 8; backlog-check.mjs 7 readers, 15 runners |
| agent-world:S23 | its plan 9; transcript-measures.mjs 6; step-measures.mjs 5 readers, 6 runners; backlog-check.mjs 4 readers, 17 runners |
| agent-world:S24 | step-unit-text.test.mjs 10; SKILL.md 7; implementer.md 5; ledger-blocks.mjs 5; its plan 5 |
| agent-world:S25 (partial) | backlog-load.mjs, deferred-records.mjs and its test, its plan: 4 each |

Runs of `backlog-check.mjs` are the hard check, not repeated reading.

## 2. Measured spend per step

Cache reads summed over each kind of spawn.

| Step | Spawns | Planner | Implementers (n) | Task reviewers (n) | Branch review | Orchestrator (model turns) |
|---|---|---|---|---|---|---|
| agent-world:S21 | 14 | 1.73M | 1.01M (6) | 0.36M (6) | 0.18M | 6.8M (42) |
| agent-world:S22 | 20 | 1.44M | 1.84M (9) | 0.62M (9) | 0.59M | 10.2M (46) |
| agent-world:S23 | 20 | 2.17M | 2.21M (9) | 0.68M (9) | 0.69M | 9.7M (38) |
| agent-world:S24 | 18 | 2.33M | 1.58M (8) | 0.40M (8) | 0.24M | 6.0M (20) |
| agent-world:S25 (partial) | 4 | 6.00M | 1.15M (2) | 0.18M (1) | — | 1.6M (5 so far) |

Planners and branch reviews are opus. Implementers and task reviewers are a
mix of sonnet and opus, per the table in SKILL.md section 4.

Other facts:

- **The orchestrator is the biggest reader.** Its context was 196k to 493k.
  Each of its 20 to 46 turns per step re-read that: 6M to 10M cache reads per
  step, more than all of that step's subagents together. It carries the design
  conversation, the studies and every earlier step.
- **Spawn start cost is small.** A fresh implementer or reviewer writes about
  5.6k tokens on its first turn and reads about 9.3k from a shared cached
  prefix (medians). Fresh spawns are not what costs.
- **Child planners re-read upstream.** The spec, the split, SKILL.md and
  sibling plans put up to 14k to 42k tokens into each planner's context. Their
  attributed cost (upper bound) was 0.14M to 0.67M cache reads per planner, 6% to 22% of its total.
  All of a planner's reads together caused 0.65M to 2.08M (30% to 47%). The rest
  is the prompt prefix and the planner's own drafts held in context.
- **Planners spend most calls reading.** The first plan write came at call
  54 of 61 (agent-world:S20), 70 of 107 (agent-world:S21), 62 of 76 (agent-world:S22), 81 of 116 (agent-world:S23), 73 of 90
  (agent-world:S24), 165 of 181 (agent-world:S25).
- **Planners loop on the validator.** `validate-plan` was named in 3 (agent-world:S21) to 14
  (agent-world:S25) calls per planner; 8 for agent-world:S20 and agent-world:S23.
- **Opening the plan is cheap.** The plan reads of implementers cost 0.08M to
  0.15M cache reads per step; of reviewers, 0.01M to 0.02M. Agents read
  sections, not the whole file.
- **Task reviews never blocked.** agent-world:S21 to agent-world:S24 had 30 task reviews and 2 fix
  re-reviews. All approved, 0 critical, 0 important. The only important finding
  came from a branch review (agent-world:S23: a planner filter the plan did not ask for),
  fixed in one wave.
- **The full check is cheap.** `node --test` ran 574 tests in 1.4 s. Running it
  in both implementer and reviewer costs almost nothing.

## 3. Hot spots, ranked by cache reads

1. **Orchestrator context.** 6M to 10M per step. The "context already sitting
   there" is not free: every poll and spawn decision re-reads it.
2. **Child planners.** 1.4M to 6.0M each, 16 to 41 model turns. 6% to 22% of
   that (upper bound) is re-reading the same spec, split, SKILL.md and sibling plan; the rest
   is exploring code and holding their own drafts. agent-world:S25 alone: 6.0M.
3. **Implementers.** 1.0M to 2.2M per step. Mostly their own code reading and
   test loops; the plan reads are 0.08M to 0.15M of it.
4. **Task reviewers.** 0.36M to 0.68M per step, 3 turns each (median), no
   blocking finding in 32. They also gate sibling summaries (agent-world:S24's rule).
5. **Not hot:** brief cutting, spawn start cost, the full suite.

## 4. Changes considered

### A. Run each child step from a fresh orchestrator session

- What: start `/step S26` in a new session (or after `/clear`). The step needs
  the item, the digest and paths; SKILL.md already says the orchestrator passes
  paths, not content.
- Measured basis: the session's first turn had 35k context. One step added
  about 20k to 50k (agent-world:S21 148k to 196k, agent-world:S23 250k to 291k, agent-world:S24 291k to 311k).
  agent-world:S22's window grew to 493k, which likely includes owner conversation:
  windows are by clock time.
- Saving (est.): a fresh session would run at about 35k to 85k instead of
  150k to 490k, so 20 to 46 turns read about 1M to 3M instead of 6M to 10M per
  step. A cold cache also costs less: agent-world:S23's window re-wrote 310k tokens, likely
  after the 28-minute branch-review wait.
- Quality risk: low. The orchestrator writes no code and plans nothing. The
  design reasoning is in the spec and the item's Decisions.
- Changes: none in SKILL.md. One line in CLAUDE.md "How work runs" could say a
  `/step` starts in a fresh session.

### B. A context pack per child step

- What: one file per remaining part, built once by one cheap spawn from the
  split and the spec: the spec sections the part covers (pasted, by number),
  the always-binding sections (constraints, decided lines), and the part's
  outline. Each close-out appends that step's `## Summary` and changed files,
  so the next planner gets its siblings' results without reading their plans.
  The planner reads the pack first and opens the full spec or a sibling plan
  only for something the pack names. The orchestrator does not build packs:
  reading the spec in its big context would undo A.
- Saving (est.): most of the up to 0.14M to 0.67M per planner spent on upstream
  reads, plus some exploring turns. Perhaps 0.1M to 0.5M per planner.
- Quality risk: low to medium. A planner could miss a spec line outside its
  sections. The pack lists the section numbers it holds.
- Changes: SKILL.md 2.3 (pass the pack path) and section 6 (append the
  Summary); planner.md (read the pack first).

### C. Planner validates once, after a full draft

- What: write the whole draft, run `validate-plan`, fix every finding, run once more.
- Saving: not measured per run. Each extra run costs a turn or two at 150k to 230k.
- Quality risk: none; the gate is the same.
- Changes: planner.md.

### D. Plan Context in the brief

- What: the brief carries the plan's Context and Global Constraints, so no
  agent opens the plan.
- Saving: small, 0.1M to 0.2M per step (measured cost of plan reads).
- Quality risk: low.
- Changes: SKILL.md 4.1.
- Worth doing only because it is cheap to do.

### E. Narrower per-task reviews

- What: keep the hard check in every review. For a sonnet task, review the
  diff and brief only. Keep the opus branch review as the deep pass.
- Saving (est.): perhaps a third of 0.4M to 0.7M per step.
- Quality risk: medium. Per-task review catches drift before siblings build on
  it and gates sibling summaries. 32 clean reviews say the deep pass rarely
  finds anything per task; they do not prove it never will.
- Changes: SKILL.md 4.2, reviewer.md. Hold until one step is measured with it.

### Rejected by the numbers

- **One warm implementer per step, doing all tasks.** Simulated by carrying
  each task's context into the next, with the same turns per task: agent-world:S21 to agent-world:S24
  task implementers would read 3.5M to 8.5M from cache instead of 1.0M to 1.9M
  (3.5x to 4.5x), ending at 146k to 223k context. Fresh spawns stay small.
- **The orchestrator plans each child itself, reusing its context.** A planner
  takes 16 to 41 model turns. At 200k to 490k per turn that is about 3M to 20M
  cache reads (est.), against 1.4M to 6.0M for a fresh planner, and it would grow
  the orchestrator for every later turn.
- **The split planner writes every child plan up front.** Children plan
  against code earlier siblings merge (agent-world:S22 read agent-world:S21's code; agent-world:S24 read agent-world:S22 and
  agent-world:S23). Up-front plans would go stale, and 63% to 86% of each plan is new work
  that would still be done. B is the workable form.

## 5. Recommendation before agent-world:S26 to agent-world:S31

Run each remaining child `/step` from a fresh session (A): it is the largest
saving and touches no quality gate. Add context packs (B) and single-pass
validation (C) for the planners. Keep fresh spawns and per-task reviews.
Measure agent-world:S26 with `step-measures.mjs` against agent-world:S21 to agent-world:S24, then decide on E.
