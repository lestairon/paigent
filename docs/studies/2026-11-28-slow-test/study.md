# Study: why owner_attention_grants_no_world_cognition is slow (2026-11-28)

Scratch worktree `.worktrees/slow-test-study`, branch `study/slow-test` from `main` at aa6d069.
Debug `test` profile unless stated otherwise. rustc 1.99.1. nproc = 16 on every reading.
cargo-nextest is **not installed** (`cargo nextest`: "no such command"). No sampling profiler is
installed (perf, samply, flamegraph and valgrind are all absent), so the split below comes from
`Instant` timers added in scratch only (sim.rs, runner.rs, owner.rs). They are discarded and not
committed.

## Numbers first

| What | Wall time | Load (loadavg 1-min, start → end) |
|---|---|---|
| Test alone, unchanged, debug | **458.3 s** | not recorded (before the addendum; the 15-min avg read 1.14 just after it) |
| Same, instrumented: run(false) / run(true) / final asserts | 227.4 s / 226.1 s / 0.04 s (453.6 s total) | one mid-run reading: 1.30 |
| Rest of the workspace tests, this test skipped (warm, run only) | 173.8 s | 16.72 → 5.03 (**under load**: 16.72 at start was my own build just finished) |
| Cold full check, recommended fix (A), fresh CARGO_TARGET_DIR | **246.0 s** total: test 229.1 s (42.1 s of it compiling), clippy 10.3 s, fmt 0.7 s, wasm32 5.9 s | 9.73 → 5.20 (agent-world:S54 active; below 16) |
| Test alone with fix A, debug | **10.9 s** (repeat: 10.7 s) | 0.91 → 0.92; 1.18 → 1.59 |
| Slowest test in the workspace after fix A | 32.2 s (`lab` shock_samples_resume::the_baseline_is_the_same_with_the_agents_running) | 4.56 → 5.57 |

Split: with the test unchanged it is 458 s of a ~632 s test phase (458 + 173.8), about **72 %** of
the test time. The 173.8 s figure was taken under load. The cold run repeats it under lighter load:
its test phase of 229.1 s, less 42.1 s of compiling and 10.9 s for the fixed test, leaves about 176 s
for the rest of the tests and doctests (loadavg 9.73 → 4.69). That corroborates 173.8 s, and the split
stays at about 72 %.
The cold full check with fix A ran 1,729 passed, 46 ignored and 0 failed, the same counts as the last
full check at main. No test printed libtest's "running for over 60 seconds" warning.

## Fixture facts (confirmed from the code)

- `TICKS_PER_GAME_DAY` = 14,400 by default (world-core `build.rs` / `day_length.rs`).
- `run()` loops `for t in 0..end` with `end = 2 * TICKS_PER_GAME_DAY + 2_000` = **30,800 ticks
  per run**, 61,600 for the test. Instrumented counters agree: 30,800 `advance` calls per run.
- Dividends were paid at t14399 and t28799 in both runs. 246 world wakes in each run. The cap rule
  hit on 22,217 tick-steps across both runs. 2 dreams. B had 18 chats, 8 nudges and 16 narrations.

## Q2: where the time goes in one run (instrumented, debug, run A; B is within 1 %)

| Bucket | Seconds | Calls |
|---|---|---|
| Whole tick loop | 227.4 | 1 |
| Test-side checks after each `advance` (`pool.step`, `debits`, `uncapped_refill`, last input) | **220.8** | 30,800 |
| … of which `SimWorld::log()`: clones the **whole** tick log | **169.4** | 92,451 |
| … the rest: mostly freeing those clones (outside the timer) | ~51 | |
| `SimWorld::advance` total | 5.0 | 30,800 |
| … `World::state_hash` | 4.5 | 30,800 |
| … `World::step` | 0.28 | 30,800 |
| … ledger clone + deltas | 0.17 | 30,800 |
| `view::perceive` (test + runner) | 0.51 | 62,045 |
| `SimWorld::world()` clones | 0.40 | 92,402 |
| Runner `on_tick` parts: perceive 0.13, deliver_due 0.08, heard 0.03, log_since 0.05, ingest 0.04, observe 0.26, dream 0.09, take_due 0.04 | ~0.7 | 30,749 each |
| Prompt building (`prompt::build`) | 0.11 | 288 |
| Model call and the rest of the turn (`play`, mock brain) | 0.012 | 246 |
| Owner round (B only) | 0.025 | 51 |
| Final asserts | 0.04 | 1 |

**Cause.** The test's own helpers call `world.log()` three times per tick, in `debits`,
`uncapped_refill` and `Pool::step`. On hour ticks there is a fourth call for the input.
`SimWorld::log()` returns `self.lock().log.clone()`, the full `Vec<LoggedTick>`, only for
`.last()` to be read. The log grows by one entry per tick, so each run does about 3 × 30,800² / 2 ≈
1.4 × 10⁹ `LoggedTick` clones. The run is quadratic in its length. Prompt building, the mock brain,
the store and ledger work and the assertions are all under 1 % each. Hashing (`state_hash`) is the
largest cost left, at about 4 s per run.

## Q3: compile profile (test unchanged, single test)

| Profile | Test run | Build of the test graph at that profile (debug artifacts already in the target dir) | Load |
|---|---|---|---|
| debug (opt 0) | 458.3 s | n/a | see above |
| opt 1 for harness, world-core, cognition, store-rows and every dependency (`--config profile.dev.package.<p>.opt-level`) | 157.5 s | 20.8 s | 3.95 → 1.52 |
| opt 2, same packages | 82.5 s | 27.4 s | 1.52 → 2.64 |
| opt 3, same packages | 74.5 s | 29.5 s | 2.64 → 2.78 |
| `--release` | 68.2 s | 18.6 s | 2.78 → 2.52 |

The cost is only partly profile-bound. Even in release the quadratic clone leaves 68 s. With fix A,
release runs the test in 0.59 s. A `[profile.dev.package.*]` override in Cargo.toml would also apply
to the wasm32 dev build (same profile) and to every `cargo build`. **Unmeasured:** that option's
effect on a warm or cold full check and on the wasm32 build. Clippy does not generate code, so
opt-level should not change what it checks, but this was not measured either.

## Q4: run(false) and run(true) on real threads

I measured `std::thread::scope` with one current-thread tokio runtime per thread (`#[test]` in place
of `#[tokio::test]`; patch in the scratch worktree only):

| Variant | Sequential | Parallel | Load |
|---|---|---|---|
| Test unchanged | 458.3 s | 235.6 s | 1.59 → 2.47 |
| With fix A | 10.7 s | 5.5 s | 1.02 → 1.18 |

**Identical inputs.** I fingerprinted each trace by hashing income, level, coin income, refill,
resonance, overdrawn, dividend ticks, cell-purchase ticks, observed, allowance_short, conditions,
wake ticks and per-record (tick, context chars, Spark charged). The hashes were
A = ce832010296877e8 and B = a5f341a9787c53a5 in all three builds: unchanged (release),
fix A (release), and fix A in parallel (debug, loadavg 10.3 at the time).

**Shared state.** Each `run()` builds its own `rig()`: a new `SimWorld::new(7, 3)`, `MockModel`,
`Runner` and `AgentMind`. The only process-wide statics in harness/cognition `src` are
`roster::UNASSIGNED`, an immutable `Models` value, and `persist::TEMP_COUNTER`, an atomic used only
for temp-file names in `write_atomic`. Nothing in this test writes state files. This was found by grep. `write_atomic` is called
only from `StateDir` methods in persist.rs, and owner.rs contains 0 references to `StateDir`.

## Q5: a cheaper fixture

No shortening is needed to reach the target. Each candidate would lose an assertion:

- **One day plus 2,000 ticks:** loses the second dividend (t28799) and the second dream, so
  `dream_calls` equality is only tested on one day. Not an option.
- **Two days without the +2,000 tail:** ends at t28799, the dividend tick itself. The cell purchases
  after the day-2 dividend (A at t28979, t29348, t29744, t30754; B at t28979, t29355, t29750, t30754)
  and the coin-income equality across them would no longer be exercised. Not an option.
- **A coarser storm cadence (`EVENT_EVERY_TICKS`):** changes the wake sequence that
  `check_world_wakes` and `woke >= 10` rely on. Not evaluated further, and unnecessary.

### Q5b: short-day build (AW_TICKS_PER_GAME_DAY=1200)

The test honors the variable, but only through `TICKS_PER_GAME_DAY`. The end tick
`2 * day + 2_000` becomes 4,400 ticks, **7×** fewer and not 12×, because the 2,000-tick tail is fixed.
Under it the test **fails** after 1.7 s (debug, own target dir) in `check_world_wakes`: "the owner
bought an earlier Persona EventStarted wake: t1344 with the owner, t1355 without, and A's own trace
does not explain tick 1350". The guards after that call (dividend, dream and owner-call counts) are
never reached, so I cannot say whether they would bite. With a 1,200-tick day, tick 1350 is a game-hour
tick (`GAME_HOUR_TICKS = TICKS_PER_GAME_DAY / 24` = 50). The test's own comment names a gap where `held_back` has no explanation for an
hour tick, and asserts "neither occurs in this fixture". At 1,200 it does occur. So the short day is
not usable for this test. A separate design-day tier would only be needed if the fix were not
available. It is not costed here.

### A stale comment (finding, not a speed issue)

The comment above the coin-income assertion says B buys a cell at t15592 that A does not, that the
day-2 pool is 9 coins against 8, and that the dividends are 3 against 2. The probe shows **both** runs
buying 1,000 units (one cell: `SPARK_CELL_UNITS` = 1,000) at t15592. Cell units bought in day 2 (t14400 to t28799) were A 10,000
and B 8,000. The dividend ticks are the same in both runs (t14399 and t28799). The comment does not
match the trace at main and should be corrected by whoever next edits this test. No assertion depends
on it.

## Q6: other tests

- No other test runs this two-run, two-day owner simulation.
- Per-test times (`RUSTC_BOOTSTRAP=1 … -Z unstable-options --report-time`, run directly on the built
  debug binaries, libtest's default parallel threads, loadavg 4.6 → 5.6). The slowest were:
  shock_samples_resume::the_baseline_is_the_same_with_the_agents_running 32.2 s,
  residuals::a_world_turn_within_its_reservation_is_never_overdrawn 27.1 s,
  app::the_same_seed_gives_the_same_export_on_the_multi_thread_runtime 24.0 s,
  app::a_day_start_decay_is_not_reported_as_the_operators_change 20.0 s, three summary tests at about
  18.5 s each, and retention::a_day_that_failed_its_write_holds_the_prune_at_its_start 16.3 s.
  Every test is under 60 s.
- The same per-tick `.log()` pattern was checked in runner.rs, app.rs, residuals.rs and
  shock_samples_resume.rs. The calls there read the log once per test or once after a run, not per
  tick. runner.rs:147 reads `log().last()` in a helper, but the runner binary takes 0.95 s in total.
  So the fix pays once. **Unmeasured:** where the time goes inside the 32 s and 27 s tests.

## Options

| | Change | Measured gain (test) | Cost | Risk |
|---|---|---|---|---|
| **A** | Test-only: each tick reads only the tick it just logged (`SimWorld::log_from(n)`, an existing API) and passes that `LoggedTick` to `debits`, `uncapped_refill` and `Pool::step`. Adds the assertion that one step logs one tick. | 458.3 s → 10.9 s (42×); full check about 7.5 min shorter per run | ~35 lines in one test file; no production code | Very low: fingerprints identical; no assertion removed or loosened; clippy -D warnings and fmt pass |
| B | A plus `std::thread::scope` for the two runs | 10.7 s → 5.5 s | ~15 lines of runtime and thread boilerplate; drops `#[tokio::test]` | Low: fingerprints identical; shared-state check by grep only |
| C | Profile override, opt 3 for the test graph, no fix | 458.3 s → 74.5 s | +29.5 s build at the new profile; changes the dev profile for every build including wasm32 (effect unmeasured) | Medium: the quadratic remains and grows with the fixture |

**Recommendation: A.** It brings the test from 458 s to 10.9 s with no production change and
unchanged traces. The full check's slowest test is then 32.2 s, under the 2-minute target. A cold full
check with A takes 246.0 s (4.1 min) in total, measured under agent-world:S54 load (loadavg 5 to 10). The step
costs one task: the patch below, plus the stale-comment fix if wanted. B is optional and saves another
~5 s. `state_hash` (about 4 s per run) is production code and is not needed for the target.

## Not measured

- A warm full check with fix A in a single command (the parts were measured separately: rest of the
  tests 173.8 s under load, the fixed test 10.9 s, clippy, fmt and wasm from the cold run).
- The profile options' effect on full-check, wasm32 and clippy time.
- Timings of the baseline and instrumented runs with load readings at start and end (they ran before
  the addendum).
- A sampling profile (no profiler installed); timer overhead was not subtracted (instrumented
  453.6 s against baseline 458.3 s).

## Appendix: fix A (`crates/harness/tests/owner.rs`, not committed)

```diff
diff --git a/crates/harness/tests/owner.rs b/crates/harness/tests/owner.rs
index 67c4a06..1184788 100644
--- a/crates/harness/tests/owner.rs
+++ b/crates/harness/tests/owner.rs
@@ -782,11 +782,8 @@ fn is_owner_call(req: &ModelRequest) -> bool {
 /// what the engine could not take, `Overdrawn`), and the Spark it bought as
 /// cells with its own coin (`CellsBought`, a world action of its money
 /// brain).
-fn debits(world: &SimWorld, outcomes: &[Outcome]) -> (u64, u64) {
-    let charged: u64 = world
-        .log()
-        .last()
-        .unwrap()
+fn debits(last: &world_core::diary::LoggedTick, outcomes: &[Outcome]) -> (u64, u64) {
+    let charged: u64 = last
         .input
         .charges
         .iter()
@@ -847,8 +844,13 @@ fn allowance_short_of(p: &cognition::perception::Perception) -> bool {
 /// floor, recomputed from the world as `AgentState::refill_tick` does, and
 /// checked against the fraction the engine carried. `before` is the world
 /// before the tick.
-fn uncapped_refill(world: &SimWorld, before: World, carry: &mut u64) -> u64 {
-    let tick = world.log().last().unwrap().input.tick;
+fn uncapped_refill(
+    world: &SimWorld,
+    last: &world_core::diary::LoggedTick,
+    before: World,
+    carry: &mut u64,
+) -> u64 {
+    let tick = last.input.tick;
     // The tick's events: those it started are in the world after it, those
     // it ended only in the world before it.
     let mut w = world.world();
@@ -907,9 +909,15 @@ impl Pool {
     /// bought), so the balance before the tick is the balance it splits.
     /// After the tick the balance is exactly the cell coins
     /// paid in less the dividends paid out.
-    fn step(&mut self, world: &SimWorld, outcomes: &[Outcome], t: u64) {
+    fn step(
+        &mut self,
+        world: &SimWorld,
+        last: &world_core::diary::LoggedTick,
+        outcomes: &[Outcome],
+        t: u64,
+    ) {
         let w = world.world();
-        let tick = world.log().last().unwrap().input.tick;
+        let tick = last.input.tick;
         let agents = i64::try_from(w.agents.len()).unwrap();
         let payouts: Vec<(AgentId, i64)> = outcomes
             .iter()
@@ -992,6 +1000,15 @@ async fn run(with_owner: bool) -> Trace {
     let mut spark = Vec::new();
     let mut all_conditions = Vec::new();
     let mut staff = Vec::new();
+    // Read only the tick each step logs: cloning the whole log on every tick
+    // made the run quadratic in its length.
+    let mut logged = r.world.log().len();
+    let mut just_logged = |world: &SimWorld| {
+        let mut new = world.log_from(logged);
+        assert_eq!(new.len(), 1, "one step logs one tick");
+        logged += 1;
+        new.pop().unwrap()
+    };
     let (mut chats, mut nudges) = (0, 0);
     for t in 0..end {
         // A short storm every 200 ticks gives the agent diary entries to
@@ -1056,14 +1073,15 @@ async fn run(with_owner: bool) -> Trace {
             }
             let before = r.world.world();
             let outs = r.world.advance().unwrap();
-            pool.step(&r.world, &outs, t);
-            let (out, cells) = debits(&r.world, &outs);
+            let last = just_logged(&r.world);
+            pool.step(&r.world, &last, &outs, t);
+            let (out, cells) = debits(&last, &outs);
             debited += out;
             bought += cells;
             overdrawn.push(overdrawn_by(&outs));
             budget_skips.push(Vec::new());
-            refill.push(uncapped_refill(&r.world, before, &mut carry));
-            let input = r.world.log().last().unwrap().input.clone();
+            refill.push(uncapped_refill(&r.world, &last, before, &mut carry));
+            let input = last.input;
             let touches = if with_owner { 3 } else { 0 };
             assert_eq!(input.owner_touches.len(), touches, "tick {t}");
             assert!(input.charges.is_empty(), "tick {t}: an owner call charged");
@@ -1085,12 +1103,13 @@ async fn run(with_owner: bool) -> Trace {
             }
             let before = r.world.world();
             let outs = r.world.advance().unwrap();
-            pool.step(&r.world, &outs, t);
-            let (out, cells) = debits(&r.world, &outs);
+            let last = just_logged(&r.world);
+            pool.step(&r.world, &last, &outs, t);
+            let (out, cells) = debits(&last, &outs);
             debited += out;
             bought += cells;
             overdrawn.push(overdrawn_by(&outs));
-            refill.push(uncapped_refill(&r.world, before, &mut carry));
+            refill.push(uncapped_refill(&r.world, &last, before, &mut carry));
         }
     }
     let records = r.world.records();```
