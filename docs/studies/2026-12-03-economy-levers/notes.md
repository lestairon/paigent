# Economy levers: moving them a little, and seeing the outcome first (viability study)

Correction, 2026-12-03: the stale `committed_levers()` noted below (SPARK_CAP == 2_500) was re-pinned to 3_000 by c60b4dc, merged at 13e807b; the study read the tree before that commit landed.

Study, 2026-12-03, branch `step/S80-room-in-the-persona-prompt` at `9cbae33`. This is an owner idea under study, not a decision. No product code was built, nothing was committed, no paid run was made and no new simulation was run: every simulation number is reused from `docs/studies/2026-12-03-spark-cap-stranding/` (`sweep.csv`, 4,000 rows, and `report.md`).

Labels: **measured** means simulation output or a paid-run reading in `bench/results/`. **Computed** means arithmetic on code values or measured numbers. **Inferred** marks my reading where nothing tested it.

The owner's words (2026-12-03): "there should be a way to better move the economy levers, and have a visual representation on what to expect based on the times we've calculated or done the math with the numbers. I feel like right now all the economy levers are destructive (do big changes), and the outcome doesn't really show until we run the simulation itself."

Mock: `levers-mock.html` in this folder. It is self-contained and makes no network fetches.

## Two kinds of thing, kept apart throughout

- **Engine levers** are constants that change the world's rules: `SPARK_CAP`, `SPARK_REFILL_PER_TICK`, `CELL_BUDGET_AT_DESIGN_DAY` (which gives `DEFAULT_CELL_BUDGET`, 4 at the 1,200-tick day), `SHIFT_ACCEPT_SPARK`, `FORGE_SHIFT_BASE_CELLS`, `STARTING_COINS`, `SPARK_CELL_PRICE_COINS` and `DIM_BELOW_PCT`.
- **Client assumptions** are rules of the scripted agents inside `crates/world-core/tests/policy_sim.rs`. They stand in for what LLM agents do, and are not world rules:
  - the hire trigger, `(cap - level) / 1,000 > cell allowance left`;
  - the hold rules (`Hold::Always` and the others);
  - the bid/ask ratchet: start at 2, +1/-1, floor 1;
  - turn demand: 30 persona and 6 money turns per agent-day, at 1,000 and 700 Spark;
  - the offer windows (1,300 / 600 ticks).
- **Every simulated outcome in this note rests on these assumptions.** No paid run can fail S5: paid runs last 3 to 5 days, and S5 needs a 10-close streak inside days 50 to 99. So S5 has no paid calibration at all.

## Short answer

- **The hypothesis holds, with one correction.**
  - The fan-out is real. One cap move (e93dfd5) touched 19 files (+278/-179 lines), re-pinned the golden hash, forced `DIM_BELOW_PCT` from 8 to 6 through a const assert, and changed a model-facing literal (`ORDER_OUT_OF_RANGE_HINT`, "2000").
  - Verdicts drawn from 3 seeds flip by luck. At 6% and 20.5% failure rates, the pinned seeds 1 to 3 all pass with probability 0.83 and 0.50.
  - The correction: the largest S5 effect of the cap move went through the simulation's own hire trigger (path (c)), which is a client assumption coupled to an engine constant. Part of the "destructive" feel comes from the simulation, not the world.
- **Most of the "what will this do" questions do not need the simulation.**
  - These are pure arithmetic over the constants: prompt room, retry affordability, the Dim/Bright lines, the order range, the surcharge ceiling, the daily Spark supply, calls per agent-day and dollars.
  - Where paid data exists, calls per agent-day follow from the Spark supply less the refill lost at the cap, divided by one Spark-per-call parameter. That parameter is stable across five paid worlds at **680 to 730** (computed). It is below both C9's ~900 and the simulation's 1,000 per persona turn.
  - Dollars, predicted out of sample from Stage B's $ per call, land within −24% to +17% (computed).
  - The simulation is needed only for the market outcomes: price, forged share, stranding.
  - On price and forged share the simulation is **not** calibrated. It predicts S1 = 2 to 3 coins where paid runs measured 6 to 9, and S3 = 20% where they measured 30 to 44%.
- **The simulation can take levers at run time without breaking purity.**
  - The cap is already per-agent world state (`SparkBucket { level, cap }`), so the simulation can set it after genesis with no world-core change.
  - The other engine levers are bare consts and need threading through `World`. `civic.settings` (agent-world:S79) already shows how, with no golden-hash change while unset.
  - A run takes about 0.3 s. A 200-seed sweep of one lever value takes about 3 minutes of CPU, so a 6-point chart for one lever fits in a few minutes on 16 cores (computed from the cited times; not timed here).
- **Recommended smallest first step** (§6): an economy-preview command, free and with no world-core change:
  - a runtime `Levers` input to the simulation, for the cap now and for the client assumptions as separately named knobs;
  - multi-seed sweeps with intervals;
  - an arithmetic panel generated from the same constants;
  - one HTML page.
  It is written as a proposed backlog item and has not been created.

## 1. Lever map: base, derived, and where the derivations hide

**Base levers (engine).** Values were read from `crates/world-core/src/constants.rs` and `crates/cognition/src/constants.rs` at `9cbae33`.

| base lever | value | read by (engine) |
|---|---|---|
| `SPARK_CAP` | 3,000 | `SparkBucket::new` only; afterwards the engine reads the per-agent `state.spark.cap` (`orders.rs` fill, `forge.rs:48`, `needs.rs:133`) |
| `SPARK_REFILL_PER_TICK` | 7 | `world.rs:146` |
| `CELL_BUDGET_AT_DESIGN_DAY` | 50, so `DEFAULT_CELL_BUDGET` is 4 at 1,200 ticks | `orders.rs:134` |
| `SHIFT_ACCEPT_SPARK` | 1,000 | `forge.rs:81,108,119` |
| `FORGE_SHIFT_BASE_CELLS` | 6 | `forge.rs:21` |
| `STARTING_COINS` | 100 | `fixture.rs:120`, `world.rs:528` |
| `SPARK_CELL_PRICE_COINS` / `SPARK_CELL_UNITS` | 1 / 1,000 | `orders.rs:366` |
| `DIM_BELOW_PCT` / `BRIGHT_AT_LEAST_PCT` | 6 / 90 | `needs.rs` (labels only; §6 of the stranding report: not read in `World::step`) |

**Derived values, by where the derivation lives.** The counts are measured by parsing and grepping at `9cbae33`.

| kind | examples | how many | drifts? |
|---|---|---|---|
| A. const expression in a constants file | `CELL_ORDER_SPARK_MAX = SPARK_CAP - SPARK_CELL_UNITS`; `MAX_MONEY_SURCHARGE_PCT = SPARK_CAP*100/MONEY_WORST_TURN_UNITS - 100`; `ECONOMY_COINS_MAX`; `RENT_MOTION_MAX = DEFAULT_CELL_BUDGET`; `DIVIDEND_INTERVAL_MAX` | 11 of 225 consts; 2 more are hidden behind a `const fn` (`DEFAULT_CELL_BUDGET`) that a text parser misses | no: the compiler derives them |
| B. hand-derived literal held by a const assert | `PERSONA_CEILING_CHARS = 10_550` (assert: at most `(SPARK_CAP-352)*4` and a multiple of 50); `DIM_BELOW_PCT = 6` (assert: `SPARK_CAP*DIM/100 <= 200` in world-core and `<= 352` in cognition); `FLOOR_RECOVERY_TICKS_MAX = 498` (a test pins `assert_eq!(…, 498)`) | 42 const asserts in the two files; 5 name `SPARK_CAP` | caught at compile time, but each needs a human re-derivation: this is the "every move breaks something" feel |
| C. runtime formula in engine code | cells per fill `(cap - level)/1_000`; Dim/Bright as a percentage of `spark.cap`; forge yield `6 * forge_pct/100` | a few | no |
| D. client rule in the simulation | hire trigger `(cap - level)/1_000 > allowance left`; `spark_at_intents` mirrors the engine fill; `PERSONA_TURN_SPARK 1_000` and `MONEY_TURN_SPARK 700` are literals copied from C9 measurements; ratchet `START_BID 2` | about 10 | **yes**: `committed_levers()` in `wake_sim.rs` still checks `SPARK_CAP == 2_500`, so on this build the agent-world:S13 reproduction prints instead of asserting (measured by reading) |
| E. literal in model-facing text | `ORDER_OUT_OF_RANGE_HINT` names 800, 43200, 8, **2000** (`CELL_ORDER_SPARK_MAX`) and 1000 (`cognition/src/route.rs:368`) | 1 string, 5 numbers | held by a test, re-pinned by hand in e93dfd5 |
| F. pinned test values | `assert_eq!(SPARK_CAP, 3_000)` (`subsistence_tests.rs:52`), `10_592` (`prompt/tests.rs:718`), Bright 2,700 in `runner.rs`, the golden hash in `world.rs:941` | literal echoes in `crates/**/*.rs`: 10_592 ×5 in 3 files; 10_550 ×5 in 2; 2_700 ×3 in 2; 1_538 ×3 in 2; 498 ×9 in 4. "3_000" ×80 in 36 files and "2_000" ×79 in 34 are mostly unrelated numbers, so grep cannot tell echo from coincidence | re-pinned by hand: e93dfd5's message lists 13 re-derived pin groups |

**Can the map be generated so it cannot drift? Yes, partly.** A text parser is not enough. My scratch parser found 11 derived consts but missed `DEFAULT_CELL_BUDGET`, because it hides behind a `const fn`. Grep cannot tell a literal echo from a coincidence.

What would work (proposal, not built):

1. **A compiler-evaluated lever table.** One `#[test] fn lever_map()` in world-core and one in cognition. Each prints one row per value, `name, value, formula, inputs`, where *value* is the const itself, so the compiler computes it. The formula and input strings come from one `lever!` macro that defines the const and records `stringify!(expr)`.
   - Cost: a macro wrapper around about 25 economy consts. There is no runtime or serde effect, and the golden hash stays as it is.
   - Kinds C and D (engine and client formulas) are written as small pure `fn`s that both the code and the table call. Example: `fn hire_line(cap, unit) -> u64`, used by the simulation's trigger and printed in the table.
2. **Kind B becomes kind A where possible.**
   - `PERSONA_CEILING_CHARS` can be `round_down_50(affordable_context_chars(SPARK_CAP, …))` instead of a literal plus an assert.
   - `DIM_BELOW_PCT` can be `min(EXPECTED_OUTPUT_UNITS*100/SPARK_CAP, …)`.
   - These two alone would have removed the manual re-derivations in e93dfd5 Task 2 and in Task 3 (`3524802`).
   - The owner's ceiling rulings stay possible as an explicit `min(derived, ruled)`.
3. **Kind E: build hint strings from the consts.** For example, `concat!`/`const_format`, or a `LazyLock<String>` in cognition (pure). The existing test that pins the hint then checks against the const and not a literal.
4. **Kind F stays as it is on purpose:** pins are the review gate (determinism.md). The table lets a pin say "= table value" instead of a bare literal where the pin is not a measurement. Measured pins (the 2,849 retry pair, the persona worst case of 8,531) keep their literals.

## 2. Why one change acts big, and what decoupling costs

**Coupling, measured on `SPARK_CAP` (e93dfd5 and the stranding report §7):**

- **Fan-out to labels and guards.** The Dim/Bright lines, `CELL_ORDER_SPARK_MAX`, the surcharge ceiling and the persona ceiling all move with the cap. Two of them (Dim, ceiling) block compilation until a human re-derives them.
- **Fan-out into world state.** The cap is in serialized `AgentState`. So the golden hash moves, and a stored world keeps its old caps. agent-world:S80 ruled "no migration", and `report::load::PRE_S80_SPARK_CAP` exists because exports without a cap must be read as 2,500.
- **Fan-out into the client.** One constant reaches the simulation by three paths: (a) the bucket, (b) the fill, and (c) the hire trigger.
  - With (c) alone at 3,000, hold-always S5 failures went from 6.0% to 18.0%.
  - With the engine fully at 3,000 and (c) held at 2,500, the rate was 7.0%.
  - So a world-rule change looks big in the simulation mainly through a client rule.
- **Discrete thresholds.** Cells are whole (1,000), the fill buys `(cap - level)/1_000` cells, Dim must be a whole percent, and the retry pair (2,849) either fits or does not. So 2,500 → 3,000 crosses several thresholds at once: Dim 8 → 6, the retry pair starts fitting at 2,849, and one more fill cell at any level.
- **Small seed counts.** The pinned verdict reads 3 seeds as a max-streak rule (§4), so a rate change from 6% to 15% shows up as a pass/fail flip on some seeds and not on others. The cap sweep shows this: the pinned seeds first flip at 2,700, while on 200 seeds the rate rises over the whole range. 2,500 against 2,600 alone (12/200 against 22/200) is not separable: p ≈ 0.07, and the intervals overlap.

**Decoupling options and their costs:**

| decoupling | lets you | golden hash | re-pins | store |
|---|---|---|---|---|
| D1. Simulation hire trigger takes a fixed Spark need (a client knob, default `cap` to keep today's numbers), not `state.spark.cap` | move the cap and read the engine effect alone | none (test code) | none if the default reproduces today's output; the `committed` tuple needs fixing anyway (`committed_levers()` is stale) | none |
| D2. Derive `PERSONA_CEILING_CHARS` and `DIM_BELOW_PCT` from the cap (kind B → A) | move the cap by 50 or 100 without a compile stop | none | none at 3,000 (same values); a later cap move re-pins only tests that echo the derived values | none |
| D3. Hint text built from consts | stop the model-facing literal drifting | none | 1 test | none |
| D4. Runtime engine levers in `World` (an `Option` per lever, falling back to the const, `skip_serializing_if` unset, like `civic.settings`) | sweep refill, allowance and accept price without a rebuild | none while unset (the `civic` pattern keeps encoding and hash: `world.rs:180-184`) | none while unset | serde change: module rebuild and republish; an older module refuses a world that sets one (`deny_unknown_fields`); `#[serde(default)]` keeps older JSON readable |
| D5. Per-world cap at genesis (fixture argument) | worlds with different caps | none at the default | none | already per-agent state; nothing new |

Cap granularity is not a problem: nothing requires the cap to be a multiple of 1,000 except that `CELL_ORDER_SPARK_MAX = cap - 1,000` must stay at or above `DEFAULT_CELL_ORDER_SPARK` (700). **As committed, steps of 100 are not legal.** The literal `PERSONA_CEILING_CHARS = 10_550` fails its assert at any cap below 3,000, and `DIM_BELOW_PCT = 6` fails at 3,400 and above (computed from the asserts). Once D2 derives both from the cap, every step of 50 from 2,500 to 3,500 passes all the asserts in the panel below.

## 3. Arithmetic or simulation, and how well each predicts

**Pure arithmetic (instant).** Computed from the code formulas, with today's prompt sizes: money worst turn 1,538 units and output reservation 352 units.

| cap | persona chars a full bucket buys → ceiling (next 50 down) | Dim max % (≤ 200 units) | Bright line | `CELL_ORDER_SPARK_MAX` | `MAX_MONEY_SURCHARGE_PCT` | lean persona pair 2,849 fits | sim hire line (client) |
|---|---|---|---|---|---|---|---|
| 2,500 | 8,592 → 8,550 (derived; the committed literal 10,550 fails its assert below 3,000) | 8 | 2,250 | 1,500 | 62 | no | 1,500 |
| 2,600 | 8,992 → 8,950 | 7 | 2,340 | 1,600 | 69 | no | 1,600 |
| 2,700 | 9,392 → 9,350 | 7 | 2,430 | 1,700 | 75 | no | 1,700 |
| 2,800 | 9,792 → 9,750 | 7 | 2,520 | 1,800 | 82 | no | 1,800 |
| 2,900 | 10,192 → 10,150 | 6 | 2,610 | 1,900 | 88 | yes | 1,900 |
| 3,000 | 10,592 → 10,550 | 6 | 2,700 | 2,000 | 95 | yes | 2,000 |
| 3,200 | 11,392 → 11,350 | 6 | 2,880 | 2,200 | 108 | yes | 2,200 |
| 3,500 | 12,592 → 12,550 | 5 | 3,150 | 2,500 | 127 | yes | 2,500 |

At 2,500 and 3,000 these match the committed values and the e93dfd5 message (persona ceiling 8,550 → 10,550, surcharge 95, order max 2,000, Bright 2,700, Dim 8 → 6). At 2,500 the surcharge of 62 uses today's 1,538-unit money turn, not the money prompt of the time.

**Flows that do not depend on the cap** (computed, 1,200-tick day, neutral endowment):

- **Spark supply:** 7 × 1,200 = 8,400 refill, plus 4 cells × 1,000 = 4,000, so 12,400 per agent-day. Endowment spread is 70 to 130% of the refill, so 9,880 to 14,920. Over 3.05 days, plus one starting bucket, that is about 13,200 per agent-day.
- **Coins:** every agent saturates the allowance, so the dividend equals cell spending at 4 coins per agent-day, and each balance follows b = B0 + W − H (stranding report §5). An agent strands when its net drain is at least B0/90, about 1.11 coins a day.
- **Calls per agent-day** ≈ (Spark supply − refill lost at the cap) / Spark per call. The calibration below gives about 705 per call.
- **Dollars per world-day** = 8 × calls × $ per call, where $ per call depends on the roster and the cache share.

**How well the arithmetic predicts paid runs.** All five worlds ran at cap 2,500 on the 1,200-tick day, 3.05 days each.

- Calls are reply counts from the I5 lines.
- The at-cap share is the whole-run share from the agent-world:S14 note's baseline table and its W1 mark.
- Supply is 12,400 + 2,500/3.05 = 13,220 units per agent-day.
- Refill lost at the cap is the at-cap share × 8,400.
- Implied Spark per call = (supply − lost) / calls per agent-day.

| world | build | calls/agent-day (measured) | at-cap share (measured) | implied Spark/call, waste ignored | implied Spark/call, waste folded in (computed) |
|---|---|---|---|---|---|
| agent-world:S13 s1 | `02030a3` | 14.7 | 35.7% | 901 | 697 |
| agent-world:S13 s2 | `02030a3` | 14.8 | 33.1% | 896 | 707 |
| agent-world:S13 s3 | `8292ab3` | 16.5 | 23.7% | 800 | 680 |
| agent-world:S13 s2b | `8292ab3` | 14.3 | 33.0% | 924 | 730 |
| agent-world:S14 s2 | `abe44bd` | 16.3 | 16.4% | 812 | 728 |

Reading:

- **One stable parameter predicts calls.** With the refill lost at the cap folded in, the implied Spark per call is 680 to 730, about ±4%, on two builds and with and without Rested wakes.
  - So calls/agent-day ≈ (13,220 − at-cap share × 8,400) / ~705. The at-cap share is itself an outcome: it needs the wake rules, so arithmetic alone gives a range, not a point.
  - The share fell from about 33% to 16% with Rested wakes (agent-world:S14), and that alone explains agent-world:S14's higher call count.
- **This contradicts the simulation's turn costs.** The 705 per call is a mix of persona, money and dream calls, so it is not directly C9's persona 900 to 1,000. Even so, the simulation charges 1,000 per persona turn and 700 per money turn at 30 + 6 turns a day: 34,200 demanded against about 12,400 supplied.
  - Real agents call about 15 times a day, and the simulation skips about 22 turns a day.
  - That gap is a calibration line for O5 (inferred).
- **Dividend equals cell coins.** K3 bought 106 cells on days 0 to 3 and paid 104 in dividends on days 1 to 4 (build `2e2b8bb`). Measured, and it agrees.
- **Dollars, out of sample.** $ per call pooled from Stage B (s1 + s2, $0.115303 / 718 = $0.000161) predicts the other worlds:

| world | predicted run $ | metered run $ | error |
|---|---|---|---|
| agent-world:S13 s3 (`8292ab3`) | 0.0647 | 0.0553 | +17% |
| agent-world:S13 s2b (`8292ab3`) | 0.0560 | 0.0549 | +2% |
| agent-world:S14 s2 (`abe44bd`) | 0.0638 | 0.0840 | −24% (cached shares fell on every brain) |

- **Dollars track calls within about ±25% at one roster.** $ per call depends on the roster and the cache share: K3 (`2e2b8bb`, Flash only) metered $0.000069 per call. Never join points across rosters.
- **K3 is left out of the calls check:** its at-cap share is not in the note, and its 5.05 days include a storm.

**Simulation outcomes against paid runs.** These are not comparable windows: the simulation reads days 50 to 99, the paid runs days 0 to 2.

| outcome | simulation (200 seeds, base, cap 2,500, mean ± 95% CI) | paid (4 worlds, cap 2,500) | reading |
|---|---|---|---|
| S1 / M3 median forged price | 2.37 ± 0.10 coins | 6, 7, 9, 7 | the simulation is about 3× low. Inferred: the ratchet's start of 2 and its ±1 steps, not the engine, set the simulated price |
| S3 / M2 forged share | 20.9% ± 0.7 | 38, 44, 36, 30% | the simulation is about 1.7× low |
| shifts delivered a day | 1.41 ± 0.05 | forged shifts 1–5 a day (s1 1/3/5, s2 3/5/4, s3 1/2/6, s2b 0/3/3) | similar magnitude; noisy |
| S5 stranding | 0/200 base, 6% hold-always | none possible in 3 days | **uncalibrated**; rests entirely on the hire, hold and ratchet rules |

So a preview page can show the arithmetic outcomes as predictions. It must show the simulation outcomes as model outputs with their client assumptions named, and it must keep paid points visibly apart (different window, build and roster).

## 4. Runtime levers, run time, and how many seeds

**Runtime levers without breaking purity.**

- `study.patch` read `STUDY_CAP` and the other overrides with `std::env` and `OnceLock` *inside world-core*. That breaks the pure-crates rule and the wasm32 build, which is why it was throwaway.
- The pure version reads env only in the test binary (`policy_sim.rs` may read env; it already reads `POLICY_SIM_ENDO`) and passes a `Levers` struct into `run(seed, mode, &levers)`.
- **Cap:** set `state.spark.cap` and `level` after `spike_world`, before tick 1. No world-core change is needed (computed from the code: the engine reads only the per-agent cap after genesis). The engine's order bound `CELL_ORDER_SPARK_MAX` stays at the compiled value. The simulation only sets a 700 line, so it does not bind (report §6).
- **Client knobs** (hire need, hold, ratchet start and step, turn costs) are plain fields of the simulation's `Levers`.
- **Refill, allowance, accept price, starting coins:** these need D4, or one build per value. Starting coins can be changed without world-core: issue or burn the difference from the commons after genesis, the way `props.rs economy_world` funds the pool (inferred; not tried).

**Run time.** Cited, not re-timed:

- About 0.3 s per 100-day run.
- 200 seeds × 3 runs (forging off, base, one policy) take about 3 minutes per config (report §3, §10).
- Configs ran in parallel against one binary.
- Computed: a 6-point lever sweep × 2 policies takes about 36 CPU-minutes, so about 3 to 5 minutes wall time on the 16-CPU machine in the agent-world:S64 note.
- **With compiled constants** each lever value also costs one release rebuild of world-core and its test. That rebuild time was not measured here; agent-world:S64 measured only debug full checks.

**How many seeds.**

- **S5 as written ("no agent strands on any seed") cannot be made trustworthy by adding seeds.** It is a maximum over seeds, so any non-zero rate fails it once there are enough seeds. The verdict must become a rate with an interval.
- Computed bounds for a rate:
  - 0 fails in n seeds gives a 95% upper bound of about 3/n: 1.9% at 200 and 1% at 300.
  - Telling 6% from 12% (α 0.05, power 0.8) needs **356 seeds per arm**. Telling 6% from 20.5% needs 85. Telling 6% from 9% needs 1,209.
- Computed sample sizes for a mean, n = (1.96σ/E)², with σ from `sweep.csv` at cap 2,500, base:
  - S1, σ 0.70: ±0.1 coin needs 189 seeds.
  - S3, σ 48‰: ±10‰ needs 89.
  - Shifts delivered, σ 0.37: ±0.05 a day needs 211.
- **Recommendation: 200 seeds per point as the default.** Use 400 when the question is a rate difference under about 6 points. Report the 95% interval and never a 3-seed verdict.
- The three pinned seeds can stay as a reproduction pin (determinism), not as the verdict.

## 5. The one page (mock: `levers-mock.html`)

The page has one lever and one row of panels. Each outcome panel carries a caption saying which client assumptions it rests on.

1. **Instant arithmetic.** A cap slider from 2,500 to 3,500 in steps of 50, with tiles that recompute in the browser from the formulas in §3: persona ceiling, Dim %, Bright, order max, surcharge ceiling, whether the retry pair fits, the simulation hire line, Spark per agent-day and calls per agent-day.
   - Tiles are marked "engine" or "client".
   - A constraint that fails turns its tile into a status message (e.g. "Dim must drop to 5%"), so the page shows *before* compiling what the const asserts would stop.
2. **S5 stranding rate against the cap.**
   - hold-always: Wilson 95% intervals on 200 seeds per point. The base policy is shown at 0 with its 1.9% upper bound.
   - Seeds 1 to 3, the pinned verdict, appear as small pass/fail marks, so the reader sees the 3-seed verdict flip inside a wide interval.
   - Assumptions: hire trigger, hold-always, ratchet, turn costs. No paid calibration.
3. **Path isolation at 3,000.** Rate and interval for a, a+b, c, a+c and all. The engine paths and the client path (c) are distinguished by fill and by label.
4. **S1 price and S3 forged share against the cap.** Simulation mean with 95% CI for the base policy, plus the paid points at 2,500 as separate diamond marks labelled with their build (`02030a3`, `8292ab3`).
   - The paid marks are never joined to the simulation line, and their caption says "days 0–2, different window".
5. **Calls and dollars per agent-day.** The arithmetic band against the paid points, per build and roster.
6. **Data table** with every plotted number.

A production page would draw each simulation panel from a sweep output file whose header records the commit, the lever values and the client knob values. The page would refuse to put two files on one line unless their commit and client knobs match.

## 6. Options, costs, and the recommended first step

| option | what you get | cost (inferred sizing) |
|---|---|---|
| O1. Arithmetic panel only: a cognition/world-core test that prints a lever table, plus a static HTML generator | instant answers for prompt room, Dim/Bright, surcharge, order range, Spark supply, calls, dollars | small: one test per crate and one script; no hash or store effect |
| O2. Simulation `Levers` input (cap and client knobs; env read only in the test binary), `--seeds 1-200` sweep mode, CSV output with a commit/levers header | per-lever charts with intervals for S1, S3, S5 and shifts; engine and client separated | small to medium: test code only (`policy_sim.rs`, `wake_sim.rs`); fixing the stale `committed_levers()` comes with it |
| O3. D2 + D3 (derive the ceiling and Dim from the cap; hints from consts) | cap moves no longer stop compilation or need hand re-derivation | small; no value changes at 3,000 |
| O4. D4 runtime engine levers in `World` (refill, allowance, accept price) | sweeps of every engine lever without rebuilds; owner-set per-world economies later | medium: serde change, module rebuild and republish, store-rows check; golden hash kept by `skip_serializing_if` |
| O5. Calibrate the client against paid runs (ratchet start/step, turn demand) and report a per-outcome "calibration gap" line | simulation prices and forged share believable at the scale of the paid runs | medium; needs the paid readings already in `bench/results`; S5 stays uncalibrated until a paid run lasts more than 10 days |

**Recommended smallest first step: O1 + O2 together, as one step.** All of it is test code plus one script, with no world-core change and no paid run. It answers the owner's request directly: move a lever a little, see the arithmetic at once and the simulated market with intervals in minutes, with paid points kept apart.

O3 should follow as soon as the next cap move is planned. O4 and O5 wait until O2's charts show which levers the owner actually wants to move.

### Proposed backlog item (not created)

```markdown
---
id: TBD (owner)
title: "Economy preview: lever table, simulation levers and a sweep page"
kind: step
status: planned
parent: TBD (owner)
tests: []
---
## Evidence
- 2026-12-03 — study docs/studies/2026-12-03-economy-levers/notes.md (viability; mock levers-mock.html)

## Decisions
- (none yet; owner idea of 2026-12-03 under study)

## Scope
- A test in world-core and one in cognition that print the economy lever table (name, value, formula, inputs), the value evaluated by the compiler.
- policy_sim: a `Levers` struct passed into `run`; the bucket cap is set on agent state after genesis; client knobs (hire need, hold, ratchet start/step, turn costs) are named separately from engine levers; env is read only in the test binary; unset reproduces today's output byte for byte.
- Fix `committed_levers()` (it checks SPARK_CAP == 2_500) so the S13 repro asserts on its own build again.
- A sweep mode (seed range, lever list) writing CSV with a header of commit, engine levers and client knobs; Wilson intervals for rates, mean and CI for S1, S3, shifts.
- A script that turns the lever table and the sweep CSVs into one self-contained HTML page; paid points from bench/results are drawn separately and labelled with build and window; files whose commit or client knobs differ are never joined.
- Out of scope: runtime engine levers in World (refill, allowance, accept price), client calibration, any change to S5's pass rule (owner's call: S5 as a rate with a bound).

## Done when
- Unset levers reproduce the committed simulation output; the cap sweep 2,500–3,000 reproduces sweep.csv's hold-always rates within their intervals.
- The page renders offline with no network fetch, and every simulated panel names its client assumptions.
```

## Owner questions this raises

1. **S5's pass rule.** Should S5 become "stranding rate under X% with 95% confidence on N seeds" instead of "zero on seeds 1 to 3"? As written, more seeds make it fail by construction.
2. **The client's price model.** Should the simulation's ratchet be calibrated to the paid prices of 6 to 9 coins before simulated S1 and S3 are used to judge an engine lever?

## Measured, 2026-12-05: Spark-allowance test (agent-world:S86)

Source for every figure here: the Results of `bench/results/2026-12-spark-allowance-test.md` (paid runs, read 2026-12-05). The tables, per-seed values and limitations are there.

**Arms (cap / refill).** A 3,000 / 7 (main), B 5,000 / 14, C 5,000 / 7, D 3,000 / 14. The B, C and D levers were for the test only, on branches that are never merged. 8 flash agents over about five 1,200-tick days (5.05): compare arm with arm only, not with D1.

**Set B against its pre-registered pass lines** (measured; means of seeds 1 to 3):

- R1 calls per agent-day: pass. 14.40 against A's 10.12 (1.42 × A, within the 18 limit).
- R2 turns skipped for Spark: **failed**. 0.63 × A, where the line asks for 0.6 or less; seed 3 alone also misses.
- R3 persona calls under 1,650 Spark: holds only trivially. No persona call in any arm was admitted under 1,650, so the line carries no information.
- R4 at-cap share: pass. 0.145, limit 0.25.
- R5 non-speech actions: pass. 1.47 × A.
- R6 persona context: pass. p50 1.12 × A, with a smaller affordability-limited share than A.
- R7 cells per agent-day: pass. 3.68, line at least 2.
- R8 forged shifts a day: pass. 2.38 against A's 1.32, and no agent at 0 coins for two closes.
- R9 dollars per world-day: **unclear**. The mean is 35% under the study estimate (a miss), seed 3 alone 28% under (within). The per-world-day estimate is the run note's own derivation from the allowance-test study's budget, not a pre-registered number.
- R10 integrity: pass (true on all 14 judged worlds, every arm).
- R11 day-4 over day-1 calls: observed only. 0.757 against A's 0.971.

**Rate-limit sleep in set B.** In seeds 1 and 2, `http 429` errors from about tick 3,470 left agents asleep for 10.7% and 5.3% of agent-ticks; seed 3 had no failed call. The owner ruled the pair judged (2026-12-05). Under the agent-world:S86 ruling of that day, a pass or miss that the sleep could have produced (either, where its direction is not shown) counts only if seed 3 alone agrees; otherwise the line is unclear. A first B run, also rate limited, is kept and not judged.

**Arms C and D** are observed values with no pass line (ratios to A):

| reading | C / A | D / A |
|---|---|---|
| R1 calls per agent-day | 0.996 | 1.407 |
| R2 turns skipped for Spark | 0.793 | 0.697 |
| R4 at-cap share | 0.638 | 1.884 |
| R5 non-speech actions | 0.929 | 1.393 |
| R8 forged shifts a day | 1.050 | 0.800 |
| R9 dollars per world-day | 1.024 | 1.352 |

**Spread.** Only A and B repeated seed 2, once each. B's forged shifts a day read 2.376 and then 0.792 on the repeat; B's seed 2 had sleep and its repeat none, so that spread mixes seed noise with the sleep.

**Under study (not decided).** Whether any change to cap or refill should follow is an idea under study. This test decides nothing and proposes no new default.

## Method

- **Read:**
  - the stranding report, patch and sweep;
  - both constants files;
  - `policy_sim.rs` and `wake_sim.rs`;
  - `civic.rs`, `world.rs`, `spark.rs`, `orders.rs`, `forge.rs`;
  - `git show --stat e93dfd5`;
  - the paid-run notes `2026-11-s13-value-slice-plan.md` (Stage B/C, C9), `2026-11-s14-wake-fixes.md`, `2026-11-k3-shock-rerun.md`, `2026-11-c2-real-8x1d.md`, `2026-12-03-s80-spark-cap.md`.
- **Computed:**
  - `sweep.csv` aggregated per (set, config, policy): Wilson intervals for fails; mean, SD and 95% CI for S1, S3 and delivered;
  - sample sizes;
  - the arithmetic table;
  - calls and $ per agent-day from the paid notes' call counts and meters.
- **Lever-map counts:** a scratch parser over the two constants files, and ripgrep counts over `crates/**/*.rs`.
- **Palette:** the mock's palette (slots 1 to 3) was validated with the dataviz validator in light and dark modes, all pairs. Light mode gave a contrast WARN for orange and aqua, which the direct labels and the data table relieve.
