# Study: speculation in the task loop, and parallel lanes for agent-world:S9

Date: 2026-11-24. Status: under study. This is an idea being studied, not a decision.

## Question

Can `/step` go faster in two ways, and at what token cost and risk?

- **(a) Speculation.** Start task N+1's implementer, on a separate worktree, while task N is still in review.
- **(b) Parallel lanes.** Run the independent child steps of a split at the same time. The test case is the agent-world:S9 v1 split: 8 parts, about 62 tasks.

A note on labels. In this study "M5" is the agent-world:S9 lanes mark. It is not the owner-read mark of the logic-layer study (`docs/studies/2026-11-24-logic-layer-plans/`).

## Method

- **Marks first.** M1–M5 and a decision rule were written in `marks.md` at 2026-11-24T08:41Z, before any data was read. They are judged here exactly as written.
- **The marks file was lost and restored.** The scratchpad was cleared, and the file went with it. It was restored verbatim at 2026-11-24T13:51:31Z, before either study agent reported. The file mtimes agree (local time is UTC−5):

| File | mtime (local) | UTC |
|---|---|---|
| `marks.md` (restored) | 08:51 | 13:51Z |
| `design.md` (agent-world:S9 lanes) | 08:54 | 13:54Z |
| `replay.md` (ledger replay) | 08:56 | 13:56Z |

- **Two agents, two halves.**
  - The ledger replay (`replay.md`) covers M1–M4. It is read-only over `.superpowers/sdd/*/progress.md`, the plans, and `git diff --name-only` on ledger commit ranges. Its scripts are `files.mjs`, `data.json` and `compute.mjs`. Tokens and seconds are taken exactly as the ledgers wrote them, and nothing is imputed.
  - The design study (`design.md`) covers M5, the mechanics, the risks and the cheapest variants. It read the agent-world:S9 split proposal in the live agent-world:S9 worktree, the v0-e spec, `.claude/skills/step/SKILL.md`, `backlog-rules.mjs` and `crates/cognition/src/prompt/tests.rs`.
- **Two speculation models.** Both use depth 1 (at most one unaccepted task ahead) and one worktree per in-flight task.
  - *Optimistic:* N+1 restarts only if N's code files intersect N+1's.
  - *Conservative:* N+1 restarts whenever N is dirty (it had a pre-review rework or any fix round), whatever the files. This covers interface breaks that share no file.
  - The verdicts below use the conservative figure, because M3's text names interface changes and only that model covers them.

## Data coverage

Only **5 of 16 ledgers** record per-task timing and tokens (tier A). These are contracts-that-deliver-goods (Tasks 11–16 only), readings-cleanup, backlog-view, k3-shock-rerun and split-during-planning.

The other 11 (tier B) record fix rounds but no durations or tokens. M1 and M4 use all ledgers that have data. M2 and M3 use the 5 tier-A ledgers only.

Two tier-A denominators are partial: readings-cleanup has no planner or branch-review tokens, and contracts covers six tasks. M3 for those is therefore an upper bound.

## Results per mark

| Mark | Bar | Result | Verdict |
|---|---|---|---|
| M1 First-pass clean | descriptive | 58/96 = 60% | descriptive |
| M2 Time saved, task loop | ≥ 20% | 22.4% conservative (24.9% optimistic) | **pass, thin margin** |
| M3 Tokens wasted | ≤ 10% of step tokens | 2.72% conservative (0% optimistic); worst ledger 8.09% | **pass** |
| M4 Consecutive file overlap | descriptive | 13/107 = 12% code files (17% with bookkeeping) | descriptive |
| M5 agent-world:S9 lanes | descriptive | 5 waves vs 8 serial runs; no pair is safe by the mark's definition | descriptive (see below) |

**Decision rule: met.** M2 and M3 both pass. The rule says "only if", so passing is necessary, not sufficient. The reasons for not building it at full scale are in the caveat and the recommendation below.

### M1 First-pass clean: 60%

- 58 of 96 review units were clean at the first review, over 15 ledgers. pipeline-state records no reviews.
- The trend matters more than the total:

| Period | Clean / units |
|---|---|
| Up to and including track-a, plus v0-c | 17/44 = 39% |
| Contracts onward | 41/52 = 79% |
| The last four ledgers | 24/27 = 89% |

- The early group's batched reviews count once each and as clean, which flatters the early figure.
- Pre-review rework counts as not clean, because for speculation it invalidates N+1 just as a failed review does.

### M2 Time: pass, 22.4% (conservative)

| Ledger | Serial loop s | Saved, optimistic | Saved, conservative |
|---|---|---|---|
| split-during-planning (agent-world:S18) | 1,032 | 27.6% | 27.6% |
| backlog-view | 1,773 | 21.7% | 6.0% |
| k3-shock-rerun | 3,999 | 22.1% | 22.1% |
| readings-cleanup (agent-world:S15) | 15,142 | 31.2% | 31.2% |
| contracts (T11–16) | 8,688 | 15.6% | 10.0% |
| **Pooled** | **30,634** | **24.9%** | **22.4%** |

Sensitivity:
- readings-cleanup is about half the pooled serial time. Without it the pooled saving is **13.9% conservative and 18.7% optimistic**. Both are under the bar.
- The per-ledger median is 22.1% under both models.
- The model leaves out costs that would all cut the saving:
  - cold Rust builds in a fresh worktree;
  - two cargo builds competing for one machine;
  - watchdog stalls (readings-cleanup T6 stalled twice at 600 s);
  - orchestrator turn time and rebases.
- readings-cleanup's large saving rests on reviews that are mostly cargo time, which is exactly what a cold second worktree erodes.

The verdict stays "pass" as the mark is written. These are caveats, not a reversal.

### M3 Waste: pass, 2.72% (conservative)

- The pooled conservative waste is 2.72% of recorded step tokens. The optimistic waste is 0%.
- The worst ledger is backlog-view, at 8.09%, with 3 restarts in 6 tasks. It is still under 10%.
- The partial denominators (readings-cleanup, contracts) make those ledgers' figures upper bounds, so the pass is robust.

### M4 Overlap: 12%

- 13 of 107 consecutive task pairs share a code file. That rises to 18/107 = 17% when ledger, plan and backlog files count.
- Low overlap means the optimistic model rarely restarts. The real gap between the two models is interface breaks, not shared files.
- `.claude/backlog.md` is touched by no single task. It is regenerated in plan, close-out and merge commits. So it is a conflict point between parallel *steps*, not between tasks.

### M5 agent-world:S9 lanes

**Waves.** The dependencies give 5 waves instead of 8 serial runs:

| Wave | Parts |
|---|---|
| W1 | P1 Places, P2 Homes and lodging |
| W2 | P3 Compartments and black box, P6 Motions and votes |
| W3 | P4 Invitations and meetings |
| W4 | P5 Agendas and cards, P7 Briefing and hygiene |
| W5 | P8 Telemetry and paid run |

**Critical path:** P2 → P3 → P4 → P5 (or P7) → P8. That is 38 of 62 tasks, in 5 child steps instead of 8.

**Safety, judged by the mark's own definition** ("no shared files, no two economy/saboteur parts at once"): **no parallel pair is safe as written.**

| Pair | Shared files | Two economy/saboteur parts | Safe by the mark |
|---|---|---|---|
| P1 ∥ P2 (W1) | `world.rs` golden-hash line, `places.rs`, rejection enums | no (P2 only) | no |
| P3 ∥ P6 (W2) | `Action` in `intent.rs`, persona action list, lab console | **yes** | no |
| P4 ∥ P6 | `store-rows/src/rows.rs`, `module/src/store.rs`, `crates/bindings`, schema version, `Action` | no (P6 only) | no |
| P5 ∥ P7 (W4) | persona prompt pins; P7 also `BRIEFING_MAX_CHARS` | no (P7 partly: Spark output cap) | no |

Every pair also collides on `.claude/backlog.md`, where the child rows sit next to each other.

**What the design study adds (its finding, not the mark's verdict).** With a catch-up step before merge (see Mechanics), two pairs become workable. Each pairs one economy lane with one non-economy lane:
- W1, P2 ∥ P1;
- P4 ∥ P6, once P3 has merged.

P3 ∥ P6 stays out: two saboteur lanes at once. P5 ∥ P7 is workable only if the catch-up re-measures the persona cap; otherwise they run in series.

## The caveat that matters most

M2 measures the **task loop**. A step is more than its task loop.

- In agent-world:S18 the planner alone took 3,923 s, against a 1,032 s task loop. The planner is about 74% of agent-world:S18's wall clock.
- So agent-world:S18's 27.6% loop saving is **about 5.3% of the whole step** (5,335 s).
- For backlog-view it is 13.0% optimistic and 3.6% conservative. For k3 it is 17.6%.
- When the planner dominates, speculation saves little that the owner would notice. The planner, the branch review and the owner's turn-around stay serial.

## agent-world:S9 lanes in detail

### Schedules

| Schedule | Tasks on path | Child steps in series | Notes |
|---|---|---|---|
| Full waves | 38 | 5 | Two saboteur lanes in W2 (P3, P6) |
| **P3 first, then P4 ∥ P6** | **39** | **5** (P2 → P3 → P6 → P5 → P8) | One economy lane beside one non-economy lane |
| The above, with P5 and P7 in series | 47 | 6 | The two prompt-cap lanes no longer overlap |
| Serial (today's `/step`) | 62 | 8 | |

**Safest schedule:** W1 as P2 ∥ P1 (merge P2 first), then P3 alone, then P4 ∥ P6, then P5 and P7, then P8 alone. With P5 and P7 in series the path is 47 tasks in 6 steps. With P5 ∥ P7 under the catch-up re-measure it is 39 tasks in 5 steps, one task more than full waves (38). In exchange, no two economy lanes ever run together.

P8 runs alone. It holds the paid run, which the owner approves, and CLAUDE.md allows no cargo build in the run's worktree while it is live.

### The blocker: persona-prompt headroom

- `worst_case_required_persona_fits_dim` (`crates/cognition/src/prompt/tests.rs`) pins the worst-case persona prompt at **3,496** characters against `PERSONA_DIM_CHARS` = **3,500**. The headroom is 4 characters.
- `.claude/rules/prompts.md`: "A cap may rise only when the plan names it." The split names the persona caps only under P3.
- P1, P2, P4, P5, P6 and P7 all add persona text: place purposes, `buy_home`, meeting actions, `post_motion` and `vote`, agenda and briefing lines.
- So **even the serial order may stop at P1 or P2**, before P3 lifts the cap. This is not only a lanes problem.
- In parallel it is worse: two lanes that each fit alone can merge over the cap. A measurement over a cap is a stop, not a re-pin.
- **Owner question:** either reorder so P3's cap work lands before P1 and P2, or let the P1 and P2 plans name a cap rise. For lanes, also split the remaining headroom into a per-lane budget.

### Wall clock (estimates, not measurements)

Scaled from agent-world:S18 (about 140 s per task, node tools) and agent-world:S15 (about 2,000–2,900 s per task, Rust with the full check), plus fixed cost per step (planner, branch review, close-out): about 1 h per step in the floor column, about 1.5 h in the realistic column. The owner's turn-around is not measured and not included.

| Schedule | Floor (agent-world:S18 rates) | Realistic (agent-world:S15 rates) |
|---|---|---|
| Serial: 62 tasks, 8 steps | ≈ 10 h | ≈ 46–62 h |
| P3 first, then P4 ∥ P6: 39 tasks, 5 steps on path | ≈ 6.5 h | ≈ 34–48 h, including 15–25% for concurrent builds and rebases |
| Full waves: 38 tasks, 5 steps | ≈ 6.5 h | ≈ 30–40 h, with the W2 risk |

The estimated saving on the critical path is 25–35% at best, and smaller in practice. The owner still sees 8 planners and 8 sets of gates.

### Tokens (estimates, not measurements)

- Floor, scaled from agent-world:S18 (about 103k per task, 229k per planner, 166k per branch review), plus saboteurs on P2, P3 and P6: **≈ 9.7 M**.
- Realistic, with agent-world:S15-sized tasks and fix rounds on the economy parts: **≈ 12–20 M**.
- Lanes do not reduce tokens. Each collided merge adds about 0.1–0.3 M for its rebase and recheck.

## Mechanics needed if built

### Speculation inside one step

- **Where it is cut from.** A second worktree, `.worktrees/<id>-<slug>-spec`, on `spec/<id>-T<N+1>`, cut at task N's commit. Never the main step worktree. The backlog-view ledger shows why: T5's half-done work in the shared worktree gave T4's re-review a false "full glob fails".
- **Clean review of N:** fast-forward the step branch to N+1's commit (`git merge --ff-only`). Reviewer N+1 reviews N..N+1 as usual.
- **Fix round on N:** rebase N+1 onto the fix N', and re-run the full check. Keep it only if the rebase is clean and the fix touches neither N+1's files nor any pinned value. Otherwise flush and re-dispatch.
- **Pins:** if N' changes any value under the step's "Pinned values", flush. Never rebase across a pin change.
- **Fix-round cap:** rounds belong to N. Speculate only during N's first review. Once N is in a fix round, stop speculating until it is clean.
- **Saboteur scope:** do not speculate on tasks in saboteur scope (`ledger*`, Spark metering, state hash). The hit rate is lowest there.
- **Reviewer N+1 is told:** the commit range, that the work was speculative, its base (N, or N' after a rebase), the N..N' diff, and the rechecked full-check result.
- **Ledger:** a `spec` column in the cost table (promoted, rebased or flushed). Flushed runs stay in the table, because they are real spend.

### Parallel lanes

- **Gate.** `/step` §1.2 refuses a step while a lower-order step is open, unless the item has `parallel:`. `backlog-rules.mjs` exempts umbrellas only, so each child in a pair needs its own `parallel:`, on `main`, before the second lane starts. It could be written at split approval (§2.10).
- **Merge order.** Dependency order, then order number. In W1, merge P2 (economy) first.
- **Catch-up step (missing today).** §7 assumes `main` has not moved since the cut. Lanes need a step before §7:
  1. rebase the lane onto `main`;
  2. re-measure and re-pin the golden hash, schema version, bindings and prompt caps; a persona total over `PERSONA_DIM_CHARS` is a stop;
  3. regenerate `.claude/backlog.md`;
  4. run the full check;
  5. have a scoped reviewer check the catch-up diff;
  6. re-run the saboteur if the catch-up touched its scope;
  7. merge `--no-ff`.
- **Index.** Option A: the second lane rebases and regenerates the index in its catch-up commit. Option B would regenerate only on `main`, which changes a CLAUDE.md rule. Option B is the owner's call.
- **Cargo.** One `CARGO_TARGET_DIR` per worktree (about 2.5 GB each, a cold build each). The machine has 16 cores and about 10 GB of RAM free. Whether two full checks fit at once is not measured.

## Prior art

- **Zuul dependent pipelines.** Each change is tested on top of the ones ahead of it. If one fails, everything behind it re-runs without it. This is the conservative model, and the catch-up step in small form.
- **Merge queues (GitHub merge queue, Bors).** `main` only ever receives a tree that passed the check as it will be merged.
- **CPU speculative execution and branch prediction.** Predict that review N is clean, then retire or flush. The predictor's accuracy is M1. The mispredict penalty is the re-run of N+1.

This repo has already done both informally:
- Task-level: spike 8a ran during 6a's review. Track-a T2–3 ran during T1's re-review, with file overlap and no recorded breakage. v0-c T7 started during T6's review.
- Step-level: agent-world:S12 was cut from agent-world:S11's unmerged branch and later rebased. agent-world:S11 ran beside agent-world:S10 under a recorded ruling.

## Risks

| Risk | Where | Guard |
|---|---|---|
| N+1 built on code that N's fix changes | speculation | Separate worktree; rebase and recheck, or flush |
| A fix re-pins a hash or cap that N+1 measured | speculation, lanes | Flush on any pinned-value change; re-measure after every rebase |
| Persona headroom (4 chars) overrun by lanes that each fit alone | W1, P4 ∥ P6, W4 | Per-lane budget; re-measure in catch-up; or land P3 first |
| Two economy or saboteur lanes at once | W2 | One economy lane plus one non-economy lane only |
| `backlog.md` conflict stops §7 | every pair | Second lane rebases and regenerates in catch-up |
| Clean textual merge that is semantically wrong | W4 | Catch-up full check plus cap re-measure, or run in series |
| Generated bindings and schema version collide | P4 ∥ P6 | Second lane re-bumps and regenerates; never merge generated files by hand |
| Concurrent cargo builds starve memory | any | Separate target dirs; measure two concurrent checks once; or serialize builds with a lock |
| Building while a paid run is live | P8 | Nothing runs beside P8's paid stage |
| Owner attention becomes the bottleneck | all lanes | Lanes rule their own open entries; present stops together |
| Hit rate lower on economy steps | speculation | Do not speculate in saboteur scope |

## Cheapest variants

- **Reading-only speculation.** While review N runs, prepare N+1's brief and have an agent read its context into a notes file. Edits start only after a clean review. No second worktree, no cargo, and no flush cost beyond the reading tokens.
- **Speculation only on tooling steps.** Node-tool builds are cheap, so the cold-build and contention costs barely apply. The hit rate is mixed: agent-world:S18 was 9/9 clean, but backlog-view (agent-world:S17, also node tooling) was 3/6 and is the worst waste case (8.09% conservative).
- **One lane pair, not a full schedule.** W1, P2 ∥ P1, with the catch-up step. This tests the merge mechanics once before anything else depends on them.
- **Serialize only the builds.** If two full checks do not fit in memory, run lanes but take a lock around the full check. The agents' thinking overlaps, and only the builds wait.

## Proposed next step

The decision rule is met, so speculation is worth trying. It is not worth building at full scale yet:
- it saves about 5% of a whole step when the planner dominates (agent-world:S18);
- the M2 margin is thin, and without readings-cleanup it falls under the bar;
- every cost the model leaves out would shrink the saving further.

So, still under study:

1. **Settle the persona headroom first.** That is the owner's question above. It blocks agent-world:S9 even in serial order.
2. **Pilot speculation small.** Use reading-only speculation, or edit speculation on one non-economy tooling step. Record each task's first-pass result, the time saved and the flushes in the ledger. A threshold such as P(clean) ≥ 0.8 before widening it is *proposed* here; it is not one of the marks.
3. **Pilot one lane pair:** P2 ∥ P1, with `parallel:` on both items at split approval, the catch-up step before §7, and P2 merged first. Before that, measure two concurrent full cargo checks once.
4. **If the pilot holds,** run P3, then P4 ∥ P6, then P5 and P7: in series (path 47) unless the catch-up re-measure is in place, in parallel with it (path 39).
5. **Owner decisions needed:** changes to `.claude/skills/step/SKILL.md` (§1.2, §2.10, §7), and option B for index regeneration, which would change a CLAUDE.md rule.
