# Spark allowance test: cap and refill for a test arm (study)

Study, 2026-12-04, at main `7393e33`. This is an owner idea under study, not a decision. Nothing was committed and no paid call was made. Free measurements ran in a throwaway detached worktree (`.worktrees/spark-study`, since removed).

Labels: **measured** means mock runs, simulation output or paid-run exports in `export/`. **Computed** means arithmetic on code values or on measured numbers. **Inferred** means my reading, not tested.

Files (untracked in the checkout): `/home/lestairon/projects/agent-world/docs/studies/2026-12-04-spark-allowance-test/arm.patch` (the test-arm patch, which builds), `…/sim.patch` (the simulation overrides), `…/sim.csv` (every simulation row, 200 seeds each).

## Recommendation

**Test arm: `SPARK_CAP` 5,000 and `SPARK_REFILL_PER_TICK` 14.** Nothing else changes except what the build forces (§4).

- **Cap 5,000.**
  - Today the largest persona turn takes 96% of the bucket; at the last paid builds it took 49%. At 5,000 it takes 58% (computed).
  - 5,000 is also the largest cap at which the default cell order can still buy the whole daily allowance (§3.2).
- **Refill 14.**
  - A typical turn now costs about 1.75× what it did at the paid builds (measured and computed, §2).
  - Refill 14 brings affordable turns per agent-day back to the paid builds' 14 to 16. It does not go above them (computed).
  - So agents get "more, not too much": the same number of turns as before, at today's bigger prompts.
- **Closest alternatives:**
  - 5,000/12: a gentler refill. It restores about 13 to 14 turns a day and keeps the empty-to-full time near today's (417 ticks against 429).
  - 4,700/14: the lower edge of the cap window in which every fill is exactly 4 cells.
- **The earlier placeholder 4,000/10 does not survive.**
  - At cap 4,000 the default cell order buys 3 cells in one fill. A second fill the same day needs 3 and only 1 is left, so it is refused.
  - Agents therefore buy about 3 cells a day instead of 4. Measured in the simulation: dividend 3.04 against 3.99 coins per agent-day.
  - Refill 10 restores only about 11 to 12 turns a day.

**Experiment:**
- Arms: baseline, both levers, cap only, refill only.
- Flash-only roster of 8 agents, 1,200-tick days, 6,060 ticks.
- 14 runs in all.
- Estimated about **$0.9**, under **$1.25** with margin, against the $3 budget (§5).

**Telemetry must come first.** The report rebuilds Spark with the *compiled* refill, so a report built from main misreads the refill arm (§6).

## 1. What the artifacts say, checked against the repo

**Proposal artifact** (Ksy3CxUiyg8mCUFmpUDUXc; written 2026-11-10, updated to 2026-11-23):

- **"Spark is free when nothing happens and short in bursts."**
  - agent-world:S13 measured agents at the cap in 23 to 36% of agent-ticks (builds `02030a3` and `8292ab3`, cap 2,500).
  - agent-world:S14 measured 16.4% after the Rested wake (`abe44bd`).
  - About 2 to 3 cells of refill were lost at the cap per agent-day.
  - Confirmed in `bench/results/2026-11-s14-wake-fixes.md` and `2026-11-s13-value-slice-plan.md`.
- **C5: agents speak only in a middle Spark band.** Under 700 Spark they take almost no turns; under 700 the engine skips the call (agent-world:S13 builds).
- **K3** (`2e2b8bb`, 2026-11-23): calls fell to about 40% by day 4, while median Spark climbed to 2,500, the cap then.
- **Stale since main moved:**
  - The "persona cap of 3,500" in Track B. It is 10,100 now (agent-world:S80 and agent-world:S83).
  - The cap of 2,500. It is 3,000 (agent-world:S80, 2026-12-03).
  - So "short in bursts" is now structural: one typical persona turn is about 54% of the bucket.
- **Its warning:** "If the cap is raised before recipes exist, Spark gets cheaper and the reason to buy cells weakens."
  - The mock arm agrees in direction: cells bought fell from about 3.4 to 2.3 per agent-day (measured, mock, noisy).

**Tracker artifact** (WPGLE8PBofSS8Sg9CiYUrs):

- **Stated design intent:**
  - "Set the commons' Spark refill to about 60–70% of a comfortable day's thinking at the median prompt size … The first live run measures the real prompt sizes that set this number."
  - "A comfortable game day is about 150,000 Spark units (about 100 turns)", written for the 14,400-tick day.
- **"A typical call is 1,520 Spark units."** This is stale: it was replaced on 2026-11-16 by Track A's Flash persona 1,008 and money 705. Main has moved again since (§2).
- **The 60–70% intent cannot hold under this test's scope.**
  - Refill's share of daily supply is 68% today, with 8,400 refill and 4,000 from cells.
  - It would be 78% at refill 12 and 81% at refill 14 (computed).
  - That is because the cell allowance is fixed.
  - So it is not the basis here. The basis is "turns per day held at the paid builds", which follows the tracker's own rule that prompt size sets the number.

**Premises in the brief that were stale** (verified):

- The last paid run was K3 at `2e2b8bb` (2026-11-23, Flash only), not agent-world:S14. main is 727 commits past it.
- The key read $5.000000 before K3 and **$4.959966 after it**. That is the latest reading I found.
- `FLOOR_RECOVERY_TICKS_MAX` is 577, not 498.
- A harness const assert also stops the build (§4).

## 2. Turn sizes on main (measured)

**Method:**
- An in-process mock: `lab --mock --agents 8 --tick-ms 0`, 3,660 ticks, seeds 1 to 3, built with `AW_TICKS_PER_GAME_DAY=1200`. It needs no store and no database.
- Compared with the two paid exports kept in `export/`, deduplicated by call key.
- Units = ceil(context/4) + ceil(output/4)×4.

| world turns | paid K3 `2e2b8bb` (cap 2,500) | paid agent-world:S14 `abe44bd` | main mock `7393e33` |
|---|---|---|---|
| persona context p50 / p90 / max (chars) | 2,441 / 3,469 / 3,500 | 2,970 / 3,480 / 3,500 | 5,857 / 6,523 / 6,788 |
| persona charged, mean (units) | 780 | 832 | 1,509 with 24-char mock replies → **about 1,625** with the paid replies' 136–141 chars (computed) |
| money context p50 (chars) | 3,175 | 3,070 | 3,285 |
| money charged, mean (units) | 834 | 800 | 812 → **about 860** with real 60–66-char replies (computed) |
| calls per agent-day | 13.95 | 16.29 | 8.0–10.0 (mock) |

**Persona turns by wake type on main (mock, median context):**

| wake | median context (chars) |
|---|---|
| heard | 5,547 |
| rested | 6,359 |
| restless | 5,861 |
| event | 6,399 |

Money turns by wake type sit at 2,929 (strategy) to 3,388 (event+strategy).

**Growth.** At K3's mix (69.5% persona), a world turn now costs about 1,391 units against 796, which is **×1.75** (computed). Persona turns roughly doubled; money turns barely moved.

**What the mock under-represents:**
- Canned replies never buy homes, join meetings, post motions or write agendas. So home, agenda and meeting sections stay empty, and the worst case is 10,100 chars against the mock's 6,788 maximum.
- Mock replies are 15–43 chars, which is why I swapped in the paid output lengths.
- So ×1.75 is a **lower bound** on today's growth.

## 3. Derivation

### 3.1 Refill: hold affordable turns per agent-day at the paid builds

- The levers study found one stable parameter across five paid worlds: about **705 Spark per call**, with the refill lost at the cap folded in (computed there, range 680 to 730).
- Scaled by ×1.75 that is about **1,230 today** (computed).
- On the arm, the mock's persona context also rose 6% (6,406 against 5,857 median), because a fuller bucket affords bigger prompts. That takes it to about **1,300**.
- Formula (1,200-tick day, neutral endowment):
  - calls/agent-day ≈ (R×1,200×(1 − a) + 4,000 cells + cap/3.05) / Spark per call
  - a is the at-cap share.

**Today.** (8,400×0.84 + 4,000 + 984) / 1,230 ≈ **9.8 calls/agent-day** (computed, with a = 16% as in agent-world:S14). The mock read 8.0 to 10.0. The paid builds made 14.3 to 16.5, about 15.3 on average.

**Refill needed to restore about 15.3 at cap 5,000 and 1,300 per call:**

| at-cap share assumed | refill |
|---|---|
| 10% | 13.3 |
| 16% | 14.1 |
| 20% | 14.6 |

The recommendation is **14**. It assumes the at-cap share stays near agent-world:S14's 16%: a bigger bucket should lower it, and a faster refill raises it.

For comparison:
- Refill 12 gives about 13.4 calls.
- Refill 10 gives about 11.6 calls.

The time to fill an empty bucket is 357 ticks at 5,000/14, against 429 today and 417 at 5,000/12. A shorter fill time makes Rested wakes come sooner.

### 3.2 Cap: turn share of the bucket, bounded by the cell order

**Turn share at the paid builds** (`abe44bd`/`2e2b8bb`: cap 2,500, persona cap 3,500):
- Largest turn 875 + 352 = 1,227 units = **49%** of the bucket.
- Typical turn about 800 = **32%**, so about 3 typical turns fit.

**Today** (cap 3,000):
- Largest turn 2,525 + 352 = 2,877 = **96%**.
- Typical turn about 1,625 = **54%**, so 1.8 turns fit.

**Restoring those ratios** would need a cap of 4,900 (3 typical turns) to 5,900 (49% largest).

**Engine bound** (found here; read in `orders.rs` `run_cell_orders` and confirmed in the simulation):
- The cell order buys floor((cap − level)/1,000) cells in a single purchase, with the level under the 700 line.
- If that number is more than the allowance left, which is 4 at the 1,200-tick day, the purchase is refused silently and nothing is bought.
- Cells actually bought per agent-day, by cap:

| cap | what happens | cells per agent-day |
|---|---|---|
| 3,000 | two fills of 2 | 4 |
| 4,000 | one fill of 3, then a second fill is refused | 3 (simulation dividend 3.04) |
| 4,700 to 5,000 | one fill of 4 | 4 (simulation 3.98) |
| 5,000 | needs the level above 0, which the floor of 50 gives after a refill | 4 |
| 5,700 and above | a fill needs 5 or more | **none**: no purchase, no dividend, no market (simulation at 6,000: S1 none, 0 shifts) |

**Exact window** (computed, default 700 line, level 50 to 699 when orders run): every fill is exactly 4 cells for caps 4,699 to 5,049. From 5,050 to 5,698 some fills need 5 and are refused. From 5,699 on, none buy.

**Coin side:** at 5,000 a fill costs 4 coins at once, against 2 today. An agent holding 2 or 3 coins, or below its KeepReserve, buys nothing where today it could top up. Watch this for low-coin agents (R7, R8).

**So the cap that best restores the turn ratios while keeping the allowance whole is 5,000.**

Two things change at 5,000:
- The whole day's allowance goes in one fill, where today it takes two.
- An agent that already spent cells at the Forge counter cannot fill at all that day.

The bound does not exist at the 14,400-tick day (allowance 50). It also moves if an agent sets its own order line.

## 4. Side effects of 5,000/14 (build checked on a throwaway patch)

**The build needs only** (`arm.patch`; the workspace with all targets and `module/` checked clean):

1. `SPARK_CAP` 3,000 → 5,000 and `SPARK_REFILL_PER_TICK` 7 → 14.
2. `DIM_BELOW_PCT` 6 → **4**. This is forced by the world-core assert: 5,000 × 4% = 200 ≤ 200.
3. The `harness/src/bench/scenarios/persona.rs` assert `DIM_EXIT_TICKS == 12 && EMERGENCY_TICKS == 614` → **8 and 610**. This is a bench pin, not model-facing, but it stops the lab from building.
4. The model-facing literal `ORDER_OUT_OF_RANGE_HINT`: "1 to 2000" → "**1 to 4000**". It would be false otherwise; a test catches it, the build does not.

**What else moves, with no assert:**
- Bright: 2,700 → 4,500.
- `CELL_ORDER_SPARK_MAX`: 2,000 → 4,000.
- `MAX_MONEY_SURCHARGE_PCT`: 95 → 225. The money brain may set a larger surcharge on its own charge (inferred: a wider range, not a forced change).
- Floor recovery is faster. The bench's emergency scenario drops from 614 to 610 ticks.
- The persona ceiling assert still holds.

**Pins that fail as tests** (expected in a throwaway branch; never merged):
- 33 world-core tests, including the golden hash, subsistence pins and order tests that assume 2 cells.
- 7 cognition tests: prompt pins showing "Spark 3000/3000", the surcharge 95, the hint and 10,592.

**Confound, inferred:**
- The Spark mood lines are percentages of the cap. For example, "Spark 2500/5000 … middling; each thought costs you."
- So the same absolute Spark reads poorer in the arm.
- Read activity by absolute Spark band as well as by tier.

### Policy simulation

Setup:
- `policy_sim`, `AW_TICKS_PER_GAME_DAY=1200`, release build, 200 seeds per row, days 50 to 99.
- S5 fails means a 0-coin streak of at least 10 days.
- Engine values come from runtime overrides (`sim.patch`).
- The baseline reproduces the stranding study: hold-always 19.5% against 20.5%, base 0/200.

| cap / refill / hire trigger | base S5 fails | hold-always S5 fails | base S1 (coins) | base S3 (permille) | base shifts/day | skips per agent-day (of 36) |
|---|---|---|---|---|---|---|
| 3,000 / 7 / follows | 0% (0–1.9) | 19.5% (14.6–25.5) | 2.60 | 250 | 1.76 | 21.7 |
| 5,000 / 7 / follows | 0% | 21.0% (15.9–27.2) | 4.51 | 291 | 2.12 | 21.4 |
| 5,000 / 7 / **held 3,000** | 0% | 20.0% (15.0–26.1) | 2.65 | 272 | 1.96 | 21.6 |
| 3,000 / 14 / follows | 0% | **1.5%** (0.5–4.3) | 3.97 | 294 | 2.14 | 13.1 |
| **5,000 / 14 / follows** | **1.5%** (0.5–4.3) | 10.0% (6.6–14.9) | 6.27 | 329 | 2.49 | 12.8 |
| **5,000 / 14 / held 3,000** | 0% | 2.5% (1.1–5.7) | 4.20 | 314 | 2.34 | 13.0 |
| 5,000 / 12 / follows | 0% | 17.0% (12.4–22.8) | 5.86 | 328 | 2.49 | 15.2 |
| 5,000 / 12 / held 3,000 | 0.5% | 11.0% (7.4–16.1) | 3.70 | 308 | 2.30 | 15.3 |
| 4,000 / 7 / follows | 0% | 17.5% | 2.70 | 299 | 1.72 | 22.7 |
| 6,000 / 14 / follows | 0% (no market) | 0% (no market) | none | none | 0.00 | 18.7 |

**Simulation readings, labelled as model outputs:**
- The cap alone barely moves stranding.
- The refill alone almost removes hold-always stranding.
- Together, the base policy strands on 3 of 200 seeds, the first base failures seen. All of them go through the simulation's hire trigger: 0 when it is held at 3,000.
- The simulated price and shifts rise with both levers.

Caveats:
- The held-trigger rows at caps of 4,000 and above partly collapse the hold-always market (4,000/7/held: 0.12 shifts a day). That is a client artifact of uncoupling.
- The simulation charges a literal 1,000 per persona turn and 700 per money turn, against about 1,625 and 860 measured today. It does not model the paid runs' price (6 to 9 coins) or forged share.

## 5. The experiment

**Order:** agent-world:S60's telemetry half is built and merged first. All arms are then cut from that one main tip. The test arm is a throwaway branch carrying `arm.patch`, never merged, with both the lab and the module built from it.

**Arms:**

| arm | change | seeds | why |
|---|---|---|---|
| A, baseline | none (main) | 1, 2, 3, 2 again | baseline and same-seed spread |
| B, both | 5,000 / 14 | 1, 2, 3, 2 again | the test |
| C, cap only | 5,000 / 7 (Dim 4, hint "1 to 4000", bench pin 15/617; computed, not build-checked) | 1, 2, 3 | attribution |
| D, refill only | 3,000 / 14 (bench pin 6/608 only; computed, not build-checked) | 1, 2, 3 | attribution |

- Every run: 8 agents, all `deepseek/deepseek-v4.1-flash-1017` (owner ruling 2026-11-23, Pro removed), 1,200-tick days, stop at **6,060** (5 days plus 60, as K3, to catch the late-run decline), no shocks.
- About 100 minutes of wall time each, so 14 runs take about 23 hours in series.

**Cost** (computed; dollars follow units; K3 metered $0.0826 per million units with dreams included, Flash only):

| arm | units/agent-day | per run (5.05 days) | runs | subtotal |
|---|---|---|---|---|
| A | about 13,300 | about $0.045 | 4 | $0.18 |
| B | about 21,200 | about $0.071 | 4 | $0.28 |
| C | about 14,500 | about $0.048 | 3 | $0.15 |
| D | about 19,700 | about $0.066 | 3 | $0.20 |
| certification | | at most about $0.005 (K3 $0.0014) | 14 | $0.07 |
| **total** | | | | **about $0.88; about $1.23 at +40%** |

Unit figures are charged Spark plus about 1,300 dream units per agent-day. The per-unit price moved by up to 25% between paid worlds with the cache share (agent-world:S14 W6).

**Pre-flight:**
- The lab refuses a run unless the key's remaining credit is at least the run cap (the floor for a fresh run) and at most `key_max_usd`.
- Without `key_max_usd` the upper bound is the cap plus $1.00, which refuses a key at $4.96.
- Set in every profile: `run_max_usd` **0.25** (more than 3× the largest estimate), `certify_max_usd` 0.20, `dry_run_max_usd` 0.25, `key_max_usd` **5.00**.
- Starting from about $4.96 and falling to about $3.7 after the 14 runs, every run sits in [0.25, 5.00].
- If the key has been topped up above $5.00 since, the dry run will show it. Raising `key_max_usd` is then the owner's call.
- Stop rule: stop if the key reading falls below $1.96 (the $3 budget).

**After the tests and agent-world:S60:**
- About $3.7 would be left on the key (computed; there is no reading after 2026-11-23).
- agent-world:S60's run at D1 length (14,400-tick days, 5 days plus 60), Flash only: about 8 × 5.05 × about 152,000 units ≈ 6.1 million units ≈ **$0.51**.
- With one Pro agent as in the D1 roster: about **$1.5**.
- Either fits with no top-up.

**Readings:**

| # | reading | source | predicted | pass |
|---|---|---|---|---|
| R1 | all calls per agent-day, dreams included (the basis of the calibration) | `llm_call_v1` (exists) | A about 10, B about 15 | B/A ≥ 1.3 on the seed means, and B ≤ 18 |
| R2 | turns skipped for Spark per agent-day | `budget_skip_v1` (exists) | B about half of A | B ≤ 0.6 × A |
| R3 | persona calls that leave the bucket under one typical turn (1,650) | Spark at admission (**new**) | B well below A | B share ≤ ½ of A's |
| R4 | at-cap share of agent-ticks | readings `at_cap` (exists, needs the run's refill) | A 16–25%, B about the same | B ≤ 25% |
| R5 | non-speech actions per agent-day (moves, homes, meetings, motions, agendas, contracts) | `tick_v1` intents/outcomes (**new report**) | B > A | B ≥ 1.2 × A |
| R6 | persona context p50, and the share of calls whose context was affordability-limited | `context_chars` (exists); cap chosen (**new**) | B ≤ A + 10% | B ≤ A + 15% |
| R7 | cells bought and dividend per agent-day; allowance-bound days | readings (exist) | B lower (mock 3.4 → 2.3) | B ≥ 2 cells per agent-day |
| R8 | forged shifts per day, median forged price, agents at 0 coins for two closes | readings (exist) | B ≥ A; price up | B shifts ≥ A, and 0 agents at 0 coins for two closes |
| R9 | $ per world-day against the units estimate | readings `cost` (exists) | within ±30% | within ±30% |
| R10 | integrity: balanced closes, overdraws with known causes, no negative balance | readings (exist) | holds | all hold |
| R11 | calls on day 4 against day 1 (K3 decline) | `llm_call_v1` (exists) | not fixed | observed only |

## 6. Telemetry gap (to split agent-world:S60)

**Already produced** by today's export and `report readings` / `calls` / `run`:
- calls by wake and brain, cost and cached share;
- skips;
- cells, dividend, allowance-bound and stranded-allowance days;
- forged shifts, price, M1 and M5;
- longest silence;
- overdraws by cause;
- day closes.

**Wrong for any arm that changes the refill:**
- The Spark rebuild (at-cap share, refill lost, band actions, persona calls at the cap) uses the compiled `SPARK_REFILL_PER_TICK` (`report/src/readings/spark.rs`).
- The manifest records `spark_cap` but not the refill.
- The lab checks only the day length against the module, so an arm lab on a main module would run silently as a baseline.
- **Build first:** the refill in the manifest, report readings that use it, and a lab-against-module check of the cap and the refill.

**New, and needed for R3, R5 and R6:**
- Spark at admission on each `llm_call` row.
- The context limit `think_budget` chose (tier cap against affordable).
- Action counts by kind.
- §11 items: topic share, places, homes, meetings, motions, agendas, and the home section's share of input chars.

**Computable later from a stored export:**
- Action counts, places, homes, meetings, motions and agendas, from `tick_v1` `input_json`/`outcomes_json`.
- Topic diversity, from `message_v1` text.
- An exact Spark rebuild, once the refill is known.

**Not computable later:**
- Spark at admission is only rebuildable.
- The chosen context limit.
- Per-section prompt sizes, including §11's home-section share. Only total `context_chars` and `dropped_optional` are stored.

## Open questions for the owner

1. **Refill 14 or 12?** 14 restores the paid builds' turns per day at today's prompts. 12 is gentler and keeps the bucket's fill time.
2. **Run the decomposition arms C and D?** They add about $0.35. Without them, B against A cannot say which lever did what.
3. **Should agent-world:S60's paid run be Flash only?** Pro was removed on 2026-11-23, but the spec names the D1 roster. This decides whether it costs about $0.5 or about $1.5.
4. **Has the key been read or topped up since 2026-11-23 ($4.959966)?** If it is now above $5.00, `key_max_usd` must rise; that is your call.

## Method

- **Artifacts:** text extracted with a scratch script (`python3 -I`); read as data.
- **Measurements:**
  - mock runs with `lab --mock` (in-process, no store), seeds 1 to 3, on main and on the arm patch;
  - the paid exports `export/k3-shock-s2` and `export/vs-s14-s2`, read with pyarrow in a scratch venv;
  - the simulation with `sim.patch` (env overrides for cap, refill and hire trigger; the agent-world:S80 study's path-isolation method).
- **Build check:** `cargo check --workspace --all-targets` and the module, on `arm.patch`.
- **Not done:** no paid call; no `dev-up` or store run.

## Added by the orchestrator, 2026-12-04

The subagent could not write this file itself; the text above is its report, copied unchanged.

- **The key has expired (measured).** `AW_RUN_DIR=2026-11-k3-shock-s2 scripts/run-real.sh dry-run` was refused: `GET /key` returned 401, "API key expired". No paid call was made. The balance figures above (§5) cannot be confirmed until the owner puts a new key in `.env`. For these profiles the new key's remaining credit must be at most `key_max_usd` (5.00).
- **Cell order, checked in `orders.rs`.** The order asks for all missing whole cells in one purchase and a refused purchase buys nothing. At cap 5,000 a level of exactly 0 asks for 5 cells and is refused; the next tick's refill lifts the level and the order then buys 4.
- **Wall-clock time (inferred from `scripts/run-worlds.sh`'s header).** One arm's seeds can run at once as one set from one worktree, each with its own database, about 100 minutes a set. Four arms are then about 7 hours, not 23. The seed-2 repeat needs its own profile. Two arms at once from two worktrees would need the owner's approval (one run marker, one key).
- **No cargo build while a set is live** in the worktree it runs from.
- **Gates for the run note.** No paid arm starts until its patch builds the lab and the module from its own worktree (the cap-only and refill-only patches were not build-checked), it passes a free mock smoke run, and the lab-against-module check of cap and refill (§6) has merged.
- **Roster.** The owner's decision of 2026-11-23 (agent-world:S16 item) removes Pro from the roster, every agent on Flash. This study reads it as applying to agent-world:S60's paid run too.
