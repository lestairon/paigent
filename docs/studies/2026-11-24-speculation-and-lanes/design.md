# agent-world:S9 parallel lanes and task-level speculation: design study

2026-11-24. Status: under study. This is a design analysis and decides nothing. No repo file was changed.

Sources:
- The agent-world:S9 v1 split proposal (read only, in the live agent-world:S9 worktree): `.worktrees/S9-v0-e-world-substance/docs/superpowers/plans/2026-11-24-v0-e-world-substance-split.md`. Its Context section and "Pinned values each part is expected to move" are what decide which files collide.
- The spec: `docs/superpowers/specs/2026-11-08-v0-e-world-substance-design.md`. It names few files: only `crates/cognition/src/memory` (§9 cards) and `crates/lab/src/minds`. So the file-level collisions below come from the proposal's Context, which supersedes the spec on code shape (premise check at acfdd5c). From the spec itself: §7 and §9 both put their work in the nightly dream and the memory/card code, which keeps P5 one lane. §5 and §10 are prompt text, all in P7.
- The skill: `.claude/skills/step/SKILL.md`, sections 1.2, 2.6, 2.10, 4, 5 and 7.
- `.claude/tools/lib/backlog-rules.mjs`, lines 136–148 (two-in-progress).
- `crates/cognition/src/prompt/tests.rs`: `worst_persona_need` and `worst_case_required_persona_fits_dim`, which pin 3,496 against `PERSONA_DIM_CHARS` 3,500.
- These ledgers: agent-world:S18 (split-during-planning), agent-world:S15 (readings-cleanup), agent-world:S14 (wake-fixes), agent-world:S13 (contracts-that-deliver-goods), agent-world:S12 (track-a-fixes), agent-world:S11 (fast-ticks-parallel-seeds) and agent-world:S5 (v0-d1-economy).

A note on labels. "M5" in the logic-layer study (`docs/studies/2026-11-24-logic-layer-plans/`) is the owner-read mark. In this study "the M5 baseline" means only the brief's "8 serial runs": eight child steps run one after another through `/step`.

## 1. Parallel lanes for agent-world:S9

### 1.1 Dependency waves

| Part | Deps | Tasks | Economy or saboteur | Earliest finish (tasks, unlimited lanes) |
|---|---|---|---|---|
| P1 Places | none | 7 | no | 7 |
| P2 Homes and lodging | none | 6 | **yes, ledger** | 6 |
| P3 Compartments and black box | P2 | 8 | **yes, Spark** | 14 |
| P6 Motions and votes | P1, P2 | 9 | **yes, ledger setters and rent** | 16 |
| P4 Invitations and meetings | P1, P3 | 8 | no | 22 |
| P5 Agendas and cards | P3, P4, P6 | 8 | no | 30 |
| P7 Briefing and hygiene | P4, P6 | 8 | partly (Spark output cap) | 30 |
| P8 Telemetry and paid run | all | 8 | no, plus a **paid run** | 38 |

The waves are:

| Wave | Parts |
|---|---|
| W1 | P1, P2 |
| W2 | P3, P6 |
| W3 | P4 |
| W4 | P5, P7 |
| W5 | P8 |

**The critical path is P2 → P3 → P4 → P5 (or P7) → P8.** It is 38 of 62 tasks, and 5 child steps instead of 8.

| Schedule | Tasks on the critical path | Child steps in series | Notes |
|---|---|---|---|
| Full waves | 38 | 5 | Two saboteur lanes at once in W2 (P3 and P6) |
| **P3 first, then P4 ∥ P6** | **39** | **5** (P2→P3→P6→P5→P8) | One economy lane beside one non-economy lane |
| The above, plus P5 and P7 in series | 47 | 6 | The two prompt-cap lanes no longer overlap |
| Serial (the M5 baseline) | 62 | 8 | Today's `/step` |

The second row costs one task of critical path. In exchange, the second wave pairs economy with non-economy instead of putting two saboteur lanes side by side. P4 is the only non-economy part ready early.

### 1.2 Is each wave safe?

**The binding constraint across every wave before P3 merges: persona headroom.**
- `worst_case_required_persona_fits_dim` measures the whole required persona prompt (`required_persona_fatigued` over `worst_persona_perception` and all wake reasons). That includes the scene line with the place purpose and the action list. It is pinned at 3,496 against `PERSONA_DIM_CHARS` = 3,500, so the headroom is **4 characters**.
- `.claude/rules/prompts.md`: "A cap may rise only when the plan names it." The proposal names the persona caps only under P3.
- These parts add persona characters:
  - P1: longer purposes in the scene;
  - P2: `buy_home` in the action list;
  - P4: four meeting actions;
  - P6: `post_motion` and `vote`;
  - P5 and P7: agenda, drive and briefing lines.
- Before P3 lifts the cap, even the serial order may stop at P1 or P2. In parallel, two lanes that each fit alone can merge over the cap, which is a stop.
- Cheapest guard: the `parallel:` reason (or the child plans) splits the remaining headroom into a per-lane character budget up front. The catch-up step re-measures the persona after the rebase.
- A finding for the owner, separate from lanes: either reorder so P3's cap work lands before P1 and P2 add prompt text, or let the P1 and P2 plans name a cap rise.

**W1: P1 ∥ P2. Conditionally safe; this is the best pair.** (Subject to the headroom above.)
- P1 is non-economy and P2 is economy, so only one saboteur lane runs.
- They share three things:
  - **The golden hash.** P1 must re-pin `GOLDEN_HASH_SEED_7_TICK_1`, because `World.places` is serialized and its purposes change. P2 re-pins it unless the posted-price field is skipped at its default. Both edit the same line in `world.rs` (about line 670), so the second merge conflicts textually. Even a clean merge would be wrong: the right value after both is a third hash that neither lane measured.
  - **`places.rs`.** P1 rewrites purposes, and P2 may add `PlaceKind::Home`.
  - **Rejection enums.** Both append a new rejection variant.
- The second lane to merge must rebase, re-measure the hash and re-pin it. That needs a catch-up path (§2.2).

**W2: P3 ∥ P6. Not safe as is.**
- Both are saboteur lanes. P3 touches `budget.rs`, Spark metering, and moves `PERSONA_*_CHARS` and `MONEY_REQUIRED_MAX_CHARS`. P6 touches the ledger setters and new rent collection.
- Both append to `Action` in `intent.rs` and to the persona action list.
- Both touch the lab console: P3 adds the admin view and P6 the staff queue.
- Use the 39-task schedule instead.

**W3 (revised): P4 ∥ P6. Conditionally safe, with one certain collision.**
- **Persistence.** Each bumps `STORE_SCHEMA_VERSION`, adds meta columns or tables in `store-rows/src/rows.rs` and `module/src/store.rs`, and regenerates `crates/bindings`. Generated bindings never merge cleanly, so the second lane re-bumps and regenerates after a rebase.
- **`Action`.** Both append to its tail.
- **Places.** Both read the renamable catalog that P1 created.

**W4: P5 ∥ P7. Unsafe as a blind merge, even when git reports no conflict.**
- Both move persona prompt pins, and the worst-case pins 3,496 and 3,277. P7 also re-sizes `BRIEFING_MAX_CHARS`.
- Each lane can fit under the cap alone and exceed it once merged. The proposal says a measurement over a cap is a stop, not a re-pin.
- Safe only if the second lane rebases and re-measures before it merges. Otherwise run them in series (47).

**W5: P8 alone.**
- It contains the paid run. `/world-run` requires owner approval, and CLAUDE.md allows no cargo build in the run's worktree while the run is live.
- Nothing runs in parallel with the paid stage in that worktree. Other lanes would need their own `CARGO_TARGET_DIR`.
- In practice, run nothing beside P8: it reads everything.

**Cross-cutting.**
- **`.claude/backlog.md`.** Each step regenerates it in its own commits (sections 2.6, 6 and 7). The child rows sit next to each other in the table, so every parallel merge conflicts there. Section 7 then runs `git merge --abort` and stops.
  - Option A: the second lane always rebases before merging and regenerates the index.
  - Option B: regenerate the index only on `main`, after the merge. This would change the CLAUDE.md rule "item change and regenerated index in the same commit". **That is the owner's call, flagged here and not decided.**
- **Cargo.** The machine has 16 cores, 15 GB RAM (10 available) and a 2.5 GB target directory.
  - Two lanes need two worktrees, each with its own cold target directory, about 2.5 GB and a full build each.
  - Running two full checks at once (workspace test, soak release, wasm, module) roughly doubles wall time for each. `owner.rs` alone takes about 500 s.
  - It is not measured whether two concurrent checks fit in 10 GB. **Measure this once before relying on it.**

### 1.3 Wall clock (estimate)

Per-task rates, implementer plus review:

| Basis | Seconds per task | Notes |
|---|---|---|
| agent-world:S18 floor | ≈ 140 | node tools, 9/9 clean |
| agent-world:S15 realistic | ≈ 2,000–2,900 | Rust, full 7-command check; implementer 1,000–1,900 s, review 850–1,000 s |
| agent-world:S13 economy task | far more | saboteur 789 s plus two fix rounds |

Fixed overhead per child step:
- the planner (agent-world:S18: 3,923 s, more than all its task work);
- the branch review (agent-world:S18: 322 s);
- a saboteur where flagged;
- close-out and the merge;
- **the owner's turn-around for the step**, which is not measured.

| Schedule | Floor (agent-world:S18 rates) | Realistic (agent-world:S15 rates, plus about 1.5 h fixed per step) |
|---|---|---|
| Serial, 62 tasks, 8 steps (M5 baseline) | ≈ 2.4 h tasks + ≈ 8 h fixed ≈ **10 h** | ≈ 34–50 h tasks + 12 h ≈ **46–62 h** |
| P3, then P4 ∥ P6: 39 tasks, 5 steps on the path | ≈ 1.5 h + 5 h ≈ **6.5 h** | ≈ 22–31 h + 7.5 h, plus about 15–25 % for concurrent cargo checks and rebase rounds ≈ **34–48 h**. The owner still sees 8 planners and 8 sets of gates; the path length is what shrinks. |
| Full waves: 38 tasks, 5 steps | ≈ **6.5 h** | ≈ **30–40 h**, the W2 risk being unacceptable |

The saving on the critical path is about 25–35 % at best. It is smaller in practice, because the dominant fixed costs (planner, owner gates) stay serial per lane and because concurrent builds slow each other. The paid run in P8 is fixed in both schedules.

### 1.4 Tokens (estimate)

- From agent-world:S18: implementer plus review ≈ 930k over 9 tasks ≈ **103k per task**. Planner 229k. Branch review plus fix ≈ 166k.
- Floor for 62 tasks: 62 × 103k ≈ 6.4 M, plus 8 planners ≈ 1.8 M, plus 8 branch reviews ≈ 1.3 M, plus saboteurs on P2, P3 and P6 (≈ 80k each) ≈ **9.7 M**.
- Realistic:
  - agent-world:S15 tasks ran about 120–170k each.
  - agent-world:S13's economy task, with resumed fix rounds, passed 1 M.
  - With fix rounds on P2, P3 and P6, the estimate is **≈ 12–20 M**.
- Parallel lanes do not reduce tokens. Rebase-and-recheck rounds add about 0.1–0.3 M per collided merge.
- These figures are estimates from scaling three ledgers, not measurements.

## 2. Mechanics

### 2.1 Task-level speculation inside one step

Today the sequence per task is: implementer N, then reviewer N, then fix rounds (at most 3), then implementer N+1, all in one worktree. The prior lesson is never to start the next implementer in the same worktree before the review finishes.

The design below is the CPU branch-prediction analogy: predict that review N is clean, and retire or flush.

**Where it is cut from.**
- A second worktree `.worktrees/<id>-<slug>-spec` on a branch `spec/<id>-T<N+1>`, cut at **task N's commit**: the predicted-clean state.
- Never the main step worktree. This is the existing lesson.

**Promotion on a clean review.**
- If reviewer N returns approved (no critical or important, and `pinned_values_unplanned` empty), the step branch fast-forwards to the speculative commit. `git merge --ff-only spec/<id>-T<N+1>` works, since the commit's parent is N.
- Reviewer N+1 then reviews the range N..N+1 as usual.

**Invalidation on a fix round.**
- If review N requests changes, the fix lands as commit N' on the step branch, and the speculative commit's base is stale.
- Rebase N+1 onto N' and re-run the full check. Promote only if the rebase is clean **and** the fix diff does not touch N+1's files or pinned values.
- Otherwise discard it (`git worktree remove`, delete the branch) and re-dispatch implementer N+1 normally.
- **Pins are the trap.** A fix round that re-measures a cap or a hash silently invalidates any pin N+1 measured. Rule: if N' changes any value listed under "Pinned values" for the step, flush. Never rebase across a pin change.

**What reviewer N+1 must be told:**
- the commit range;
- that the work was speculative and its base (N, or N' after a rebase);
- if rebased, the diff between N and N', so it can check that N+1 does not rely on code the fix changed;
- that the full check was re-run after the rebase, with its result.

**Ledger.**
- Add a column to the cost table: `step | agent | model | tokens | duration | spec`, where spec is one of promoted, rebased or flushed.
- Flushed spawns stay in the table, because they are real spend.
- Each task line records `speculative from <sha>` and the outcome.

**The 3-fix-round cap.**
- Rounds belong to task N; speculation never consumes them.
- Speculate only while N is in its first review. Once N enters a fix round, stop speculating until N is clean. Each extra round would flush the N+1 work again.
- A task needing a third round moves up a model tier (section 4), so a flush there is likely anyway.

**The saboteur.**
- It runs only in section 5 (whole-branch), so it does not interact with per-task speculation.
- Do not speculate on tasks inside saboteur scope (`ledger*`, Spark metering, state hash). Their review is the riskiest, and the hit rate is lowest there.

**Repo precedent for speculation.**
- agent-world:S12 (`2026-11-11-track-a-fixes`) was cut from agent-world:S11's **unmerged** `econ/short-day` and rebased onto the final main later. That is step-level speculation; its ledger records the cost: "a rebase onto the final main".
- The same ledger records "Tasks 2-3 dispatched to a fresh implementer in parallel" while Task 1's fix round was being re-reviewed. That is task-level speculation, in this repo, apparently in the same worktree. It is likely the origin of the "never start the next implementer before the review finishes" lesson. The separate speculative worktree above is the answer to it.

**Cargo.** The speculative worktree builds in its own target directory while reviewer N runs the full check. That makes two concurrent full builds (see §1.2).

**Expected value.**
- Saving ≈ P(clean first pass) × review time. Waste ≈ (1 − P) × implementer tokens and time.
- First-pass-clean tasks seen in the ledgers read:

| Step | First-pass clean |
|---|---|
| agent-world:S18 | 9/9 |
| agent-world:S15 | 5/5 shown |
| agent-world:S14 | 2/4 shown (T3 two rounds, T4 blocked and owner-ruled) |
| agent-world:S13 T2 | 0/1 (two rounds plus saboteur fixes) |
| agent-world:S12 | 1/2 batches (T1 one round) |
| agent-world:S5 | 1/2 (T3 two rounds) |

- So: about 90–100 % on tooling and cleanup steps, about 50 % on economy and pin-heavy steps.
- P2, P3 and P6 are the second kind, and they are the critical path.

### 2.2 Parallel lanes (child steps at once)

**Worktrees.**
- One per child, as today: `.worktrees/<child id>-<slug>` on `step/<child id>-<slug>`, each cut from the `main` that holds all its deps (for example, P4 is cut after P3 merges).
- One target directory per worktree.

**The gate that actually bites.**
- `backlog-check`'s two-in-progress rule counts items whose status is `in-progress`. Section 2.6 sets that status **on the step branch**, and `main` sees it only when the step merges, by which time it is closed.
- So on `main`, two children are rarely both in-progress, and the rule seldom fires there.
- The gate that does stop a second lane is **§1.2**, read on the main checkout: any step with a lower `order` that is not closed, with no `parallel:` on this item.
- The children get consecutive orders at approval (2.10). So P6 (order after P3 and P4) is refused while P3 or P4 is open.
- To run lanes, `parallel: <reason>` must be on the child item **on `main` before the second lane starts**.
  - It could be written in at split approval (2.10), since the reason is known from the proposal, for example "P4 and P6: access vs voting; collision on schema version, rebased before merge".
  - Or it could be a separate commit on main, which strains the "item edits travel with their work" rule.
- **Verified:** `backlog-rules.mjs` exempts umbrellas only. Each item in a pair needs its own `parallel:`.

**Merge order.**
- Merge in dependency order, then by order number. In W1, merge P2 (economy) first and then P1, so the economy lane's pins and saboteur result go in against an unchanged main.
- The second lane's re-pin is then a non-economy re-measure.

**Catch-up (missing today).**
- Section 7 assumes `main` has not moved since the cut. It aborts on any conflict and runs no check after a clean merge.
- Parallel lanes need a merge-queue step before section 7:
  1. rebase (or merge `main` into) the lane branch;
  2. re-measure and re-pin the golden hash, schema version, bindings and prompt caps by the "Pinned values" rule; Always re-measure the persona worst case: a merged total over `PERSONA_DIM_CHARS` is a stop.
  3. run the full check;
  4. a scoped reviewer (sonnet if only pins moved; opus if any economy or Spark code moved) checks the catch-up diff;
  5. re-run the saboteur if the catch-up touched its scope;
  6. then merge `--no-ff`.
- This is Zuul's dependent pipeline in a small form: test each change on top of the ones ahead of it in the queue.
- It is also the GitHub merge queue or Bors invariant: main only ever receives a tree that passed the check as it will be merged.
- **Repo precedent for lanes:** agent-world:S11 (`2026-11-11-fast-ticks-parallel-seeds`) ran in parallel with agent-world:S10 (economy measurements, `econ/measure`), under a recorded ruling: different crates; "rebased on main after the measurements merge and before its own"; "costs a small merge conflict if wrong".

**Index regeneration.** Use option A from §1.2: rebase, then regenerate `.claude/backlog.md` in the catch-up commit. Option B needs the owner.

**Closing the umbrella.** The last child to merge closes agent-world:S9 (section 7). With lanes, "last" is whichever merges last; the rule already handles that.

## 3. Risks and the cheapest safe variant

| Risk | Where | Cheapest safe variant |
|---|---|---|
| A speculative N+1 built on code that fix round N changes | §2.1 | **Speculate only the reading**: while review N runs, prepare N+1's `task-brief` and have an agent read the context (files, graph queries) into a notes file. Edits start after the clean review. No worktree, no cargo, no flush cost beyond the reading tokens. This captures most of the implementer's orientation time, which is often a large share of its tokens. |
| Persona headroom (4 chars) overrun by two lanes that each fit alone | W1, P4 ∥ P6, W4 | Per-lane character budget in the `parallel:` reason, plus a persona re-measure in the catch-up step. Or land P3 (which names the caps) before any prompt-adding lane. |
| Pins invalidated across tasks or lanes (golden hash, persona worst-case, schema version) | §1.2, §2.1 | Never speculate or parallelize across a pin listed for both. Flush on any change to a pinned value. Re-measure after a rebase; never trust a merged pin. |
| Two saboteur or economy lanes at once | W2 (P3 ∥ P6) | **Run parallel lanes only as one economy lane plus one non-economy lane**: W1 P2 ∥ P1, then P3 alone, then P6 ∥ P4. The cost is one task on the critical path (38 → 39). |
| Merge conflict on `backlog.md` stops section 7 | every pair | The second lane rebases and regenerates the index in its catch-up commit. Moving regeneration to main only is the owner's call. |
| A clean textual merge that is semantically wrong (two prompt additions over the cap) | W4 | Run P5 and P7 in series (path 47), or run the catch-up full check plus the cap re-measure before merging. A cap overflow is a stop. |
| Generated `crates/bindings` and schema version collide | P4 ∥ P6 | The second lane re-bumps and regenerates after rebasing. Never resolve generated files by hand. |
| Concurrent cargo builds starve memory or slow each other | any lane or speculation | Use separate `CARGO_TARGET_DIR`s. Measure two concurrent full checks once, with 10 GB free. If they do not fit, run lanes but serialize the full checks with a lock: the agents' thinking overlaps and only the builds wait. |
| Building while a paid run is live | P8 | No lane runs beside P8's paid stage. Any other build uses a target directory outside the run's worktree, as CLAUDE.md requires. |
| Owner attention becomes the bottleneck (two lanes each raising rulings and stops) | all | Each lane rules its OPEN entries itself (section 3). Only money, deletion and contradictions of decided lines stop. Present both lanes' stops together. |
| Hit rate overstated from agent-world:S18 | §2.1 | Before adopting edit-speculation, record each task's first-pass result on agent-world:S9's children. Turn it on only if P(clean) ≥ about 0.8 over a part. |

## 4. Recommendation (under study)

1. Keep task execution serial within a step. Pilot **reading-only speculation** on one non-economy child (P1 or P4), and record the hit rate and the time saved in the ledger.
2. Pilot **one lane pair: W1, P2 (economy) ∥ P1 (non-economy).** First: Do this only once the persona-headroom question is answered: a per-lane budget, or a cap rise named in the plans.
   - put `parallel:` on both items on main at split approval;
   - add the catch-up step (rebase, re-pin the golden hash, full check, scoped review) before section 7;
   - merge P2 first.
3. If the pilot holds, use P3, then P4 ∥ P6 (path 39), and P5 then P7 in series unless the catch-up re-measure is in place.
4. Everything here changes `/step` (`.claude/skills/step/SKILL.md` sections 1.2, 2.10 and 7) and, under option B, a CLAUDE.md rule. Those are owner decisions.
