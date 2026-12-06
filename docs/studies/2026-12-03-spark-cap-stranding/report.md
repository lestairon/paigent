# Why hold-always strands an agent at SPARK_CAP 3,000 (agent-world:S80 study)

Study, 2026-12-03, branch `step/S80-room-in-the-persona-prompt` at `32d977a`. No paid run, nothing committed.

**Measured** means simulation runs. **Computed** means arithmetic on measured numbers (Wilson 95% intervals, probabilities, closed-form checks). **Inferred** marks my reading where it was not tested separately.

## Short answer

- **Seed variance first.** hold-always strands an agent at 2,500 too.
  - Over 200 seeds, S5 fails on **12/200 at 2,500** (6.0%, CI 3.5–10.2%), first on seed 20 with a 28-day streak.
  - At 3,000 it fails on **41/200** (20.5%, CI 15.5–26.6%).
  - Seeds 1–3 just missed it at 2,500. Computed: the chance that all three seeds pass is about 0.83 at 2,500 and 0.50 at 3,000.
  - The committed base policy fails on 0/200 at both caps.
- **The cap still triples the rate, and the cause is a derived value, not the engine's cap.**
  - The scripted client in the simulation hires when `(cap − level) / 1,000 > cell allowance left`.
  - With the engine fully at 3,000 and only this hire trigger pinned at 2,500, the rate is **7.0% (CI 4.2–11.4)**, within noise of the 2,500 baseline.
  - With only the trigger at 3,000 and the engine at 2,500, the rate is 18.0%.
  - This trigger belongs to the simulation's client rule. It is not part of the world engine.
- **Mechanism, the same at both caps.**
  - The stranded agent is a low-yield agent: yield rank 6–8 of 8 in 45 of the 57 stranded cases. It is never the best smith, so it gets no offers and no wages.
  - Cells are coin-neutral, because every agent spends its 4-coin allowance and the pool pays 4 back as dividend.
  - So its balance falls by exactly what it pays for shifts. At 0 it stays there: the dividend buys that day's cells, and there is no wage to climb out with.
  - hold-always makes shifts expensive (mean S1 5.0 coins at 2,500, against 2.4 in the base) because workers can always afford the accept, so asks ratchet up.
- **Changes in e93dfd5 that do not reach this simulation:**
  - `DIM_BELOW_PCT` and Bright: measured as having no effect here, and backed by reading the code.
  - `CELL_ORDER_SPARK_MAX`: reaches the sim but does not bind.
  - `MAX_MONEY_SURCHARGE_PCT` and the hint: they live in cognition.
- **Owner's question:** hold-always stands for the agent-set Spark cover, which is not built (agent-world:S13 Task 17, ruling 4 option ii). Should S5 on it bind the cap, given that it fails at 2,500 too and the cap effect runs through the simulation's own hire rule?

## 1. The two logs

From the SUMMARY lines; each cell reads 2,500 / 3,000.

| hold-always seed | S5 | accepted | forged coins/day | balances min/med/max | accept skipped for lack of Spark | held turns/agent-day |
|---|---|---|---|---|---|---|
| 1 | 0 / 1 | 183 / 232 | 8.92 / 13.58 | 40/90/147 / 15/98/154 | 80 / 91 | 15.1 / 13.6 |
| 2 | 0 / 28 | 163 / 202 | 7.42 / 14.32 | 20/82/166 / 10/66/189 | 105 / 148 | 15.3 / 14.7 |
| 3 | 0 / 1 | 182 / 218 | 12.14 / 14.04 | 16/86/189 / 33/88/168 | 230 / 148 | 14.8 / 13.5 |

- The dividend is 4.00 / 3.98 coins per agent-day, matching cell spending at both caps. What changes is the flow of shift coins, which roughly doubles on seed 2.
- **hold-always-incl-money** had `offered=0` on all 200 seeds at 2,500 (measured). Its 2,500 pass is vacuous, so it is excluded from everything below.

## 2. What the hold policies hold

- **hold-always:** whenever today's single accept is unused, the agent skips any persona turn (1,000 Spark) that would leave it below `SHIFT_ACCEPT_SPARK` (1,000). It does this whether or not any offer exists. Money turns are never held.
- **hold-conditional:** the same, but only while a fitting offer is open.
- **hold-always-incl-money:** also holds money turns. This is the agent-world:S13 artifact.

## 3. Seed variance (200 seeds; a run takes about 0.3 s)

| cap | policy | S5 fails/200 | % (CI) | seeds 1/2/3 | worst streak |
|---|---|---|---|---|---|
| 2,500 | base | 0 | 0 (0–1.9) | 0/0/0 | 0 |
| 2,500 | hold-always | 12 | 6.0 (3.5–10.2) | 0/0/0 | 29 |
| 3,000 | base | 0 | 0 (0–1.9) | 0/0/0 | 0 |
| 3,000 | hold-always | 41 | 20.5 (15.5–26.6) | 1/28/1 | 39 |

- Failing seeds at 2,500: 20, 45, 77, 79, 91, 108, 124, 130, 143, 145, 152, 168.
- S5 does not move in one direction per seed: seed 2 goes 0 → 28 and seed 20 goes 28 → 1.

## 4. Trace

`trace.csv` covers seeds 2 and 20 at both caps. The residual (close minus open minus the listed flows) is **0 on all 3,200 agent-days**, so the listed flows (dividend, wages, refunds, cell coins and escrow) account for every coin.

Seed 2 at 3,000, agent 7 (yield 4, the lowest):

- **No work.** 0 accepts and 0 wages in 100 days.
- **Cells are neutral.** Dividend 4 a day, cell coins 4 a day.
- **Hires almost daily.** Its bid ratchets from 2 to 7, and it pays 95 coins net over the run.
- **Balance path.** 100 → 60 (day 38) → 20 (day 61) → 0 at the close of day 70. It closes at 7 on day 71 (a refund), then at 0 on days 72–99. That window streak of 28 is the logged S5.
- **Still active at 0.** It holds about 19 persona turns a day and closes days with 1,020–1,920 Spark. It cannot hire because its balance is below its bid.

The same thing happens at 2,500 on seed 20. Agent 7 (yield 5, rank 7) takes 0 accepts, pays 96 net, first closes at 0 on day 70, and has a streak of 28.

Across all 57 stranded agents (200 seeds, both caps):

- Net shift coins paid: 94–172.
- Wages: 0 for 14 agents, and 10 coins or less for 29.
- Yield rank 6–8: 45 of the 57 (11/12 at 2,500, 34/45 at 3,000).

## 5. Closed form

The symbols: A = `DEFAULT_CELL_BUDGET` (4), p_c = `SPARK_CELL_PRICE_COINS` (1), B0 = starting coins (100), W = wages, H = shift coins paid.

```
b_i(d) = b_i(d-1) + D_d - C_i,d + W_i,d - H_i,d
D_d    = (1/N) * sum_j C_j,d        (the pool returns all cell coins evenly)
C_i,d  <= A * p_c
```

- **Cells cancel.** Every agent saturates the allowance (`bought_all` ≈ 4 × 800 agent-days), so C = D = 4 and **b_i(t) = B0 + W_i(t) − H_i(t)**.
- **Strand day.** t0 is the first day on which H − W ≥ B0. From there the agent is absorbed: the dividend is spent on cells the same day, and only a wage gets it out.
- **S5 fails** when t0 ≤ 89 with no later wage. For a steady net drain r = H − W per day, that means r ≥ B0/90 ≈ 1.11 coins a day.
- **Check against the trace:**

| agent | net drain, days 0–59 (coins/day) | crosses B0 | first 0 close |
|---|---|---|---|
| seed 2 at 3,000, agent 7 | 1.28 | day 70 | day 70 |
| seed 20 at 2,500, agent 7 | 1.27 | day 70 | day 70 |
| seed 2 at 2,500, agents 7 and 5 | 0.62 and 1.00 | below the 1.11 threshold | never (end at 17 and 1 coins) |

- **Which levers move each term:**
  - **h (hires per day).** Once the day's allowance is spent, the hire trigger reduces to `level ≤ cap − SPARK_CELL_UNITS`: 1,500 at 2,500 and 2,000 at 3,000.
    - Computed from day-close Spark levels in the traces (money-turn levels were not traced), the share of closes at or under that line is 49% and 65% at 2,500 (seeds 2 and 20), against 91% and 97% at 3,000.
    - For agent 7 the shares are 28% and 18% at 2,500, against 99% and 88% at 3,000.
    - This is how the cap reaches hiring.
  - **p̄ (price).** Set by the ratchet: start at 2; the bid goes up 1 when an offer expires below the ask and down 1 on delivery; the ask goes up 1 on any day with an accept.
  - **W (wages).** Set by yield rank through `World::smiths`, together with `SHIFT_ACCEPT_SPARK` and `SHIFT_ACCEPTS_PER_DAY`.
- **Population means (measured).** Agents with no wages pay 62.7 coins net at 2,500 and 90.0 at 3,000. There are 169 of them at 2,500 and 63 at 3,000.

## 6. What in e93dfd5 reaches this simulation

| change | reaches the sim? | evidence |
|---|---|---|
| `SPARK_CAP` | Yes, three paths: (a) the bucket cap and start level; (b) the engine's cells per fill, `(cap − level)/1000`, which the simulation mirrors in `spark_at_intents`; (c) the simulation's hire trigger | code |
| `DIM_BELOW_PCT`, Bright | No. `needs::conditions` is not called in `World::step` outside tests | A build overriding the cap at runtime to 2,500, with Dim at 6, reproduced 12 SUMMARY lines of `task-4-sim-2500.log` exactly (base and the three hold policies, seeds 1–3) |
| `CELL_ORDER_SPARK_MAX` | Reaches it but does not bind: the simulation only sets a 700 line | Same 12-line match, built at 2,000 |
| `MAX_MONEY_SURCHARGE_PCT`, hint | No: both live in cognition | world-core's dev-dependencies are only `proptest` |

Sanity checks:

- A build with `SPARK_CAP` 2,500 and `DIM_BELOW_PCT` 8 in the source reproduced all 63 SUMMARY lines byte for byte, and its REPRO assert passed. It moves cap and Dim together, so it does not isolate Dim on its own.
- The unpatched path at 3,000 reproduces the 12 matching lines of `task-4-sim-1.log`.

## 7. One lever at a time (an extra beyond the skip condition)

hold-always on 200 seeds. The base policy fails on 0/200 in every row.

| bucket / fill / hire cap | paths at 3,000 | fails | % (CI) | shift coins/day | mean S1 | offers |
|---|---|---|---|---|---|---|
| 2,500/2,500/2,500 | none | 12 | 6.0 (3.5–10.2) | 8.60 | 5.03 | 558 |
| 3,000/2,500/2,500 | (a) | 10 | 5.0 (2.7–9.0) | 10.18 | 6.02 | 556 |
| 3,000/3,000/2,500 | (a)+(b) | 14 | 7.0 (4.2–11.4) | 11.00 | 6.36 | 568 |
| 3,000/2,500/3,000 | (a)+(c) | 24 | 12.0 (8.2–17.2) | 14.50 | 7.34 | 681 |
| 2,500/2,500/3,000 | (c) | 36 | 18.0 (13.3–23.9) | 12.62 | 6.46 | 686 |
| 3,000/3,000/3,000 | all | 41 | 20.5 (15.5–26.6) | 16.07 | 8.06 | 687 |

- **No reverse isolation for (a) and (b).** `buy_commons_cells` does not clip a purchase to the bucket cap, so a fill cap above the bucket cap would overfill and waste coins. (b) can therefore only be measured on top of (a).
- **Reading:** the engine at 3,000 without (c) stays within noise of the 2,500 baseline. Turning (c) on is what raises offers and failures.
- **Effects do not add.** (a)+(c) is 12% against 18% for (c) alone. Inferred: the extra headroom spreads wages to more agents (129 agents with no wages under (a) alone, against 169 at 2,500).

## 8. Cap sweep (runtime cap, all paths together, 200 seeds)

| cap | hold-always fails | % (CI) | seeds 1/2/3 (the pinned simulation) | base fails |
|---|---|---|---|---|
| 2,500 | 12 | 6.0 (3.5–10.2) | 0/0/0 pass | 0 |
| 2,600 | 22 | 11.0 (7.4–16.1) | 0/0/0 pass | 0 |
| 2,700 | 36 | 18.0 (13.3–23.9) | 0/16/0 fail | 0 |
| 2,800 | 31 | 15.5 (11.1–21.2) | 22/0/0 fail | 0 |
| 2,900 | 34 | 17.0 (12.4–22.8) | 0/11/0 fail | 0 |
| 3,000 | 41 | 20.5 (15.5–26.6) | 1/28/1 fail | 0 |

- On 200 seeds there is no cap where S5 "first fails": it fails at every point, 2,500 included.
- The rate rises up to 2,700 and then levels off at 15–20%.
- On the pinned seeds 1–3, the verdict first flips at 2,700.
- One base seed at 2,800 has a 4-day streak, under the 10-day threshold.

## 9. What hold-always stands for, and the options (owner's call)

hold-always is the scripted version of the agent-set Spark cover (`cover` in `policy_sim/endo.rs`), which is not built in cognition. An agent using it keeps 1,000 Spark ready for an accept all day, offer or no offer, and gives up about 13–15 persona turns a day to do it. Real agents run the base policy, which holds S5 on 200/200 seeds at both caps.

Options; nothing was changed:

1. Do not let S5 on hold-always bind the cap.
2. If the cover is built later, judge it on many seeds and fix stranding through the market levers in the closed form: B0, the price ratchet or a bid ceiling, and spreading wages beyond the top-yield smith. The `capped` and `smith-walk` policies were not tested together with hold-always.
3. Tie the simulation's hire trigger to a fixed Spark need instead of `cap − level`, so the simulation measures engine levers. This is a test change and would change pinned outputs.
4. Run the pinned S5 verdict on more seeds: 200 seeds take about a minute per policy.

## 10. Toward previewing lever changes

The closed form (b = B0 + W − H, with cells cancelling while the allowance is saturated), the hire-line identity `level ≤ cap − 1,000`, and `sweep.csv` say which term each constant moves and give failure rates with intervals per cap. A sweep of 200 seeds × 3 runs takes about 3 minutes per config, so a preview chart per lever is practical. Nothing was built for it.

## Method

- **Worktree.** A throwaway `.worktrees/S80-study`, detached at `32d977a`, now removed.
- **Patch** (`study.patch`):
  - `world_core::constants::study` reads `STUDY_CAP` (the bucket in `SparkBucket::new`), `STUDY_FILL_CAP` (`run_cell_orders` plus the simulation's mirror) and `STUDY_HIRE_CAP` (the hire trigger) once from the environment. Unset means the committed behaviour.
  - `study_main` reads `STUDY_SEEDS` and `STUDY_POLICIES` and prints per-agent STUDY lines.
  - `STUDY_TRACE` prints the per-day trace.
  - All additions only read state; §6 shows behaviour is unchanged.
  - No const assert was relaxed.
  - `trace.csv` came from the first revision of the patch, in which the per-day accounting ran only under `STUDY_TRACE`.
- **Builds.** Only `cargo test --release -p world-core --test policy_sim`, run one at a time with `AW_TICKS_PER_GAME_DAY=1200`. The 2,500 / 8 source build was made once and then reverted. Configs ran in parallel against one binary.
