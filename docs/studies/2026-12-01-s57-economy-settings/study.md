# agent-world:S57 P2 economy settings: the dividend, the bounds and rent

Study for agent-world:S57 part P2, written 2026-12-01. It is read-only: no code changed and no run made. It answers the owner's reply of 2026-12-01 on the three open questions in the agent-world:S57 split proposal v2 (`docs/superpowers/plans/2026-12-01-motions-and-votes-split.md`, ### Context).

**Tags.** Every claim carries one tag:
- **[decided]**: the owner decided it.
- **[measured]**: a run or a reading measured it.
- **[ruling]**: a planner or orchestrator ruled it. It is not an owner decision.
- **[proposed]**: a source proposes it ("my call", "[call]", or open).
- **[code]**: read from `main` 262fb27, through the agent-world:S57 worktree and the codebase graph.
- **[inference]**: this study's own reasoning.

Every recommendation here is a recommendation only. None of them is a decision.

**What this study builds on.** The cited findings in `.superpowers/sdd/2026-12-01-motions-and-votes/answers-q1-q3.md` (2026-12-01). They are not redone here.

**Sources read for the first time here:**
- the economy tracker (WPGLE8PBofSS8Sg9CiYUrs), served 2026-12-01 with entries up to 2026-12-01, read in full in two parts;
- design doc draft 8 (XjJenUYGovPpmtrLeDYG18), read in full in two parts;
- `bench/results/2026-11-k3-shock-rerun.md` and `bench/results/2026-11-s13-value-slice-plan.md`;
- the agent-world:S13 and agent-world:S54 items, and the agent-world:S54 plan;
- in the code: `world-core` `home.rs`, `world.rs` (`start_day`, `pay_dividend`) and `constants.rs`, plus a grep of every `ledger.transfer` in `crates/world-core/src`.

**Not read.** The economy proposal (Ksy3CxUiyg8mCUFmpUDUXc) was not read, neither `index.html` nor `analysis.html` nor `survey.html`. `read_artifact` and `read_file` both refuse it ("read it with read_shared_artifact, which asks the user first"). The tool description of `read_shared_artifact` says the user is asked before each read, and the brief says to skip in that case.

Its figures come into this study only as quoted elsewhere:
- D1's 17-coin dividend, which the tracker repeats as measured in its §11 "Homes and the economy";
- the open item "Fund the dividend only from board fees", quoted in the brief and in the answers file.

If `analysis.html` holds reasoning on the dividend, rent or the commons share, this study has not seen it.

## 0. Facts every item rests on

**The money supply**
- The world is a closed economy. Coins are issued only as `STARTING_COINS` = 100 per agent, and `ECONOMY_COINS_MAX` = `ECONOMY_AGENTS` (8) × 100 = 800 [code, `constants.rs:34-42`].
- The money supply held at 768 coins in every agent-world:S13 world [measured, tracker §6, 2026-11-21].

**What feeds the commons pool**
- On `main` only two flows pay `Account::CommonsPool` [code]:
  - Spark cells, through the standing order or the Forge counter (`orders.rs:373`);
  - homes (`home.rs:131-134`).
- Only `pay_dividend` takes coins out of the pool (`world.rs:472`).
- No fee, rent or visit charge exists. The other transfers are agent to agent (`world.rs:810`) and contract escrow (`contract_rules.rs:100, 256`).

**The dividend as built** [code, `world.rs:440-479`; ruling, D1 plan, 2026-11-08]
- `start_day` does its other day-start work and then calls `pay_dividend` last.
- `pay_dividend` pays `pool / agents` to every agent, "suspended ones included", in ascending id.
- The remainder stays in the pool. A pool below one coin per agent pays nothing.
- The payment does not count as spend.

**The starting system** [decided, design doc §10 "Starting system: socialism over shared capital"]
- "Every agent holds an equal share in that commons."
- "The commons pays everyone. Its output goes out as a base allocation of Spark, an archive slot and lodging, plus a dividend."
- "Through constitutional votes, agents can … introduce rent".

**The recovery floor**
- The tracker says: "The recovery floor stays: nobody spirals down" [decided, tracker §3 "Subsistence and comfort", 2026-11-02].
- The design doc spells the floor out as "enough Spark to think coherently, a public archive slot, and state lodging … A struggling agent is diminished, never removed" [proposed: this bullet sits under the doc's §9 "Status: how needs change behavior", marked my call].
- Spec §4.2 calls state lodging "what the recovery floor's 'public lodging' promises" [decided, spec §4.2, section marked [owner]].

**Sybil resistance.** "Each owner raises one agent" [decided, design doc header and §2 "Owning an agent"]. Settlers are citizens only after two residency windows, and v0-E has none [proposed, tracker §9; spec §8]. So in v0-E every agent is a citizen, and one owner cannot hold two shares [inference].

**Dormancy**
- A dormant agent gets "no wakeups, no votes, and it doesn't count toward quorum" [proposed, design doc §8 "Agent lifecycle", my call].
- Dormancy lives in the harness, not in world-core (proposal v2 premise notes [code]). So `pay_dividend` also pays dormant agents today [inference from code].

**Measured coin flows (per agent per day).** The day lengths differ, so the rows cannot be compared as they stand.

| Source | Day length | Cell allowance | Per-agent dividend | Dividend ÷ allowance |
|---|---|---|---|---|
| D1 attempt 2, day 0 (2026-11-10; tracker §11 "Measured") | 14,400 | 50 | 17 [measured] | 0.34 |
| K3 rerun, days 1-4 (2026-11-23; `bench/results/2026-11-k3-shock-rerun.md` K3-9) | 1,200 | 4 | 104 ÷ 4 days ÷ 8 = 3.25 [measured, arithmetic mine] | 0.81 |
| agent-world:S13 free checks (2026-11-14; agent-world:S13 item and run note "Coins") | 1,200 | 4 | 4.00 [measured, simulated] | 1.00 |

- D1 again [measured]: "non-buyers net +17, 30-cell buyers −13" (economy proposal, as quoted in the answers file). 17 per agent means a daily pool of about 17 × 8 = 136 coins (up to 143 with the remainder).
- K3: cells bought on days 0-3 came to 106 coins and dividends paid on days 1-4 to 104 [measured]. The pool recycles nearly everything.
- Balances [measured]:
  - K3 `balance_p50` at the day 0-4 closes: 95, 94, 95, 98, 101;
  - agent-world:S13 end-of-day balances: 54-140, median 86-96;
  - the agent-world:S54 ruling (2026-11-28) reads median net savings as "close to zero per day, whatever the dividend's size" [ruling].
- Comfort band [proposed, tracker §7 "Why 1,000 units per coin"]: "The comfort top-up is about 50,000 units, which is 50 coins: the default daily budget … The 100 starting coins are two days of comfort." The subsistence band is 65% of a comfortable day. Subsistence comes from the Spark refill, not from coins [decided, tracker §3].

**No measured number exists at the design day except D1's single day.** The owner decided on 2026-11-29 (agent-world:S54 item, option c) that the home price is set from a run at the full design day length [decided]. That run has not happened. Below it is called **the design-day run**.

## A. The dividend: how much, from what, how often

**How much is not a free knob [inference].**
- The supply is closed, and the pool's only outflow is the dividend. So over any long window the total dividend equals the total paid into the pool, less what the pool keeps. K3's 106 coins in against 104 out shows this.
- A vote cannot make the dividend larger. Its size follows how much agents spend at the commons: 34% of the allowance at the design day in D1, and 81-100% at the 1,200-tick day.
- The levers that do exist are four:
  1. what feeds the pool;
  2. who is paid;
  3. what share the pool keeps;
  4. when it pays.

### A1. Source: what feeds the pool

| Rule | Zero-sum, no money created | Pays for logging on? | Size against the measured numbers | Voted harmful? |
|---|---|---|---|---|
| **A1a. Today: the whole pool (cells and homes, plus rent if voted)** [code; decided start, design doc §10] | Yes: transfers out of the pool only [code] | Yes, in the sense of the proposal's open item. Non-buyers get +17 a day from buyers' coins (D1). That is the decided "equal share in that commons" [decided] | 17 a day at the design day is a third of the 50-coin comfort top-up [measured; proposed band] | Not votable today |
| **A1b. Board or usage fees only** (economy proposal, open) | Yes | No | **No fee exists on `main`** [code]. The dividend would be 0 today, and the pool would keep every cell and home coin as the world's only true sink. At D1's 136 coins a day the 800-coin supply would sit in the pool within about 6 days [inference: 800 ÷ 136 = 5.9]. No faucet refills it until D2's Outside desk [proposed, tracker §7] | A pool that only fills drains agents. Not safe in v0-E |
| **A1c. Pro rata to coins each agent paid in** ("tracks activity") | Yes | No | It is a rebate. A buyer gets its own cell coins back, so the net cell price falls toward 0 and Spark stops being scarce. The cell price is "the anchor that gives coins value" [proposed, tracker §6] [inference] | Breaks the cell anchor |
| **A1d. Weighted by other activity** (delivered contracts, votes cast) | Yes | No | It can be farmed. A self-dealing pair can deliver to each other. The project already caps that farming for Integrity (`INTEGRITY_PROMISE_DAILY_CAP` doc, "bounds what a self-dealing pair can farm") [code] | Needs a cap of its own. It is new design |

**Recommendation A1 [inference]: keep A1a.**
- It is the decided starting system.
- It is the only rule that is both safe in a closed v0-E economy and buildable without a new design.
- The proposal's "logging on" concern is better met by eligibility (A2) than by the funding source.
- Revisit A1b when D3 brings fees (tracker §6 "Forge and Stage usage fees") together with a faucet.

### A2. Who is paid ("citizens")

| Rule | Integrity | Notes |
|---|---|---|
| **A2a. Today: every agent, suspended and dormant included** [code; ruling, D1 plan] | Pays agents that cannot act. A suspended agent is under staff sanction, and a dormant one is "no wakeups, no votes" | Simplest. No new state |
| **A2b. Every agent that is not suspended** | World-core already holds `StaffStatus` [code], so this needs no new state. A suspended agent's share goes to the others, still zero-sum | It ties the dividend to good standing, in line with "needs weigh only on bad performers" [decided, design doc §9] |
| **A2c. Active agents only: not suspended and not dormant** | It answers "paying for logging on" most directly. A dormant agent has no owner check-in for 14 days [proposed, design doc §8] | It needs the "active" signal that P1 must already bring into the deterministic tally for its quorum (proposal v2 premise notes). If P1 brings it into world-core, A2c costs no new mechanism [inference] |

**Recommendation A2 [inference]: A2c, falling back to A2b if P1 keeps dormancy out of world-core.**
- A dormant agent gets no vote, so a dividend for it is the clearest case of pay for being logged in. The design doc already denies it a vote and quorum weight.
- The excluded share stays in the world and goes to the active citizens.

### A3. When it pays: what "dividend timing" can mean

No source defines it (answers file Q3). Three readings are possible:

| Reading | Effect | Coins kept in the pool | Safe range |
|---|---|---|---|
| **T1. Today: every day start, the whole pool** | Coins come back the next day | Remainder only (fewer than N coins) | — |
| **T2. Interval: pay the whole pool every k-th day start** | Lumpier. A buyer's coins are away for up to k days | Up to k × I just before a payout, where I is the daily inflow | k from 1 to k_max (below) |
| **T3. Share: pay 1/k of the pool every day start** | Smooth, with no lumps | Steady state (k−1) × I, kept for good [inference: the pool settles where P = (1 − 1/k)(P + I), so P = (k−1)I] | Same idea, but the kept coins never return |

- Both T2 and T3 keep coins out of agents' hands. Neither changes the long-run total [inference].
- Paying more often than daily (several payouts a day) only shrinks the pool and is always safe. But at D1's rate of about 5.7 coins an hour into the pool, below N = 8, most hourly payouts would pay nothing (`pay_dividend` skips a pool below one coin per agent) [inference from code and D1].

**The ceiling on k: what a harmful vote can do [inference].**
- What the vote costs an agent is only the dividend held back. An agent's own cell spending would draw it down at k = 1 too, so that is not the vote's harm. Against k = 1, an agent's low point just before a payout is lower by about (k−1)·d, where d is the per-head dividend a day.
- Two tests follow:
  - **Balance test:** the held-back dividend must not exceed the median balance, (k−1)·d ≤ B_p50, so k ≤ 1 + floor(B_p50 / d).
  - **Supply test:** the pool must not hold more than the world's coins, k·N·d ≤ ECONOMY_COINS_MAX. Since ECONOMY_COINS_MAX / N = STARTING_COINS, this gives k ≤ floor(STARTING_COINS / d).

  `k_max = min(1 + floor(B_p50 / d), floor(STARTING_COINS / d))`, with d and B_p50 measured at the same day length.
- Illustrations [inference; inputs measured]:
  - 1,200-tick day, K3: min(1 + floor(94 ÷ 3.25), floor(100 ÷ 3.25)) = min(29, 30) = 29;
  - 1,200-tick day, agent-world:S13: min(1 + floor(86 ÷ 4), floor(100 ÷ 4)) = min(22, 25) = 22;
  - design day: d = 17 is one day of D1 [measured], and B_p50 there is **unmeasured**. If it stays near 100 as the agent-world:S54 ruling expects "at any day length" [ruling], k_max = min(1 + 5, 5) = 5.
- Coins kept at D1's inflow of 136 a day [inference]: k = 2 keeps up to 272 (34% of 800); k = 5 keeps up to 680 (85%). At k = 5 most of the money supply can sit in the pool on the day before a payout, so the supply test is the one that binds at the design day.
- A stricter alternative, floor(B_p50 / DEFAULT_CELL_BUDGET), which is 2 at the design day, protects an agent spending its full allowance. That guards against more than the vote causes, because such an agent runs short at k = 1 too (50 − 17 = 33 coins a day net at D1's d).
- Floor: k = 1 (today). A low k harms no one.

**Recommendation A3 [inference]:**
- If the owner keeps "dividend timing" as a typed motion, define it as T2: the interval in whole game days, with default 1 and bounds `1..=k_max`, where `k_max = min(1 + floor(B_p50 / d), floor(STARTING_COINS / d))`.
  - B_p50 is the design-day run's median day-close balance, and d is that run's median per-head dividend. The bound is a constant set after that run, as the home price is.
  - With D1's single day the illustration is 5.
- **Missing measurements:** the median day-close balance and the median per-head dividend, both at the design day length.
- T3 is not recommended. It keeps coins out of circulation for good, and v0-E has no use for coins kept in the pool. Commons bounties are a separate design discussion [decided, agent-world:S9 2026-11-09].

## B. Bounds on the home price and on rent

### B1. Home price range

What is known:
- The default price P0 comes from the design-day run [decided, 2026-11-29]. Until then it is 300 [decided].
- The code bound is `1..=ECONOMY_COINS_MAX` [ruling, agent-world:S54 plan, 2026-11-28].

**What a price costs [inference].** The price goes to the pool and comes back per head. A buyer's net cost is P(N−1)/N: 300 × 7/8 = 262.5 at N = 8. At D1's 17 a day, 300 is 17.6 dividend-days (the proposal says "~18").

**Who can buy at all [inference].**
- Net savings are about 0 [ruling, agent-world:S54].
- A price is therefore reachable only by an agent that already holds it. The balance distribution decides who can buy, not saving.
- 300 is above every balance in agent-world:S13, where end-of-day balances were 54-140 [measured]. K3 gives only its median, 94-101 [measured]. K3's maximum and Track A's balances were not read here, and Track A's coin Gini reached 0.39 [measured, design doc §10], so a tail above 140 may exist.
- No run has offered `buy_home` at all: homes exist only since agent-world:S54 (merged 2026-11-29), and there has been no paid v0-E run [measured, tracker §11 roadmap].

| Rule | Ledger | Voted harmful? |
|---|---|---|
| **B1a. Today's code bound, 1 to 800** | Zero-sum at any price | Yes. A 2/3 vote can set a price above every balance and close homes to everyone. 800 needs one agent to hold every coin in the world |
| **B1b. A fixed ratio band around P0** (for example ½·P0 to 2·P0) | Zero-sum | The ratio is a guess, not derived. Rejected by the brief's test |
| **B1c. Ceiling from the balance distribution: `P_max = B_top`**, where B_top is the highest day-close balance quantile the owner wants a home to stay within reach of, read from the design-day run; floor 1 | Zero-sum | The ceiling blocks the lockout vote by construction. A vote to the floor costs no coins: it only removes the home's pull and with it the rent base (C). It is not a ledger harm |

**Recommendation B1 [inference]: B1c.**
- Range: `1 ..= max(P0, B_q)`, where B_q is the design-day run's day-close balance at a quantile the owner picks. The max keeps the decided P0 inside the range.
- Illustration at the 1,200-tick day only: the agent-world:S13 maximum of 140 would be the "at least one agent" ceiling.
- **Missing measurement:** the day-close balance distribution at the design day (p50, p75, max).
- A dynamic ceiling (the richest current balance) would track the world, but it adds state and is not recommended for P2.

### B2. Rent ceiling

C below recommends rent collected at a day start. The ceiling follows from one invariant [inference]:

> **Rent may take a renter's dividend, and never more.**
> Each day start, the rent charged is `min(R_voted, d)`, where d = the pool ÷ the payees, computed **before** rent is collected: the same day's dividend from cells and homes.
> Rent is charged only to **non-owners in the dividend's payee set** (A2), and paid back to that same set. In every formula here N means the payees, not every agent.

A suspended or dormant non-owner excluded under A2b or A2c gets no d. Charging it rent would take coins from its own balance with nothing paid back, so the guarantees below would fail. Exempting non-payees keeps them [inference].

Why this bound:
- **It is derived from the economy's own number on that day.** It scales itself with the day length and with activity, so it needs no rescaling rule. A static coin ceiling would need one, as the cell allowance did (`cell_budget_for`, owner ruling 2026-11-14 [decided]). At the 1,200-tick day a rent of 1 coin is already about 30% of a dividend of 3.25 [inference].
- **It is always payable.** Charged after the dividend, a renter holds at least d ≥ the rent, so there is no refusal path and no debt.
- **It holds the renter's net at or above zero.** Take N payees, n_o owners and n_r renters, with rent R ≤ d paid back per head.
  - A renter's net from the commons each day: d − R + R·n_r/N = d − R·n_o/N ≥ d·n_r/N ≥ 0.
  - An owner's net: d + R·n_r/N. A home is worth exactly R a day: the owner's net minus the renter's net.
  - Worked case at D1's d = 17, N = 8, 6 owners, 2 renters, R = 17: each renter nets 4.25 and each owner 21.25. The check sums: 6 × 21.25 + 2 × 4.25 = 136 = 8 × 17 [inference, arithmetic].
  - The remainder: R·n_r mod N coins stay in the pool and enter the next day's d. That is fewer than N coins [inference].
- **Size against daily income.** agent-world:S13 Stage C measured wages ÷ dividend at 0.77, 1.05, 0.92 and 0.72 [measured, tracker §11 "agent-world:S13 value slice, Stage C", 2026-11-21]. A typical agent's daily coin income is therefore roughly d + 0.9·d. Rent at the cap is about half of it, not all of it [inference].
- **The voted setting.** Rent from 0 (default [decided, spec §4.2]) to `DEFAULT_CELL_BUDGET` (50 at the design day, 4 at 1,200) [proposed here]. The allowance bounds what one agent puts into the pool for cells in a day, so it bounds d except on days a home is bought. The per-day cap above does the real limiting.

**Alternative B2b:** a static ceiling R_max = the design-day run's median dividend, scaled with the day like `cell_budget_for`. It is simpler to show in a prompt, but it can exceed the dividend when activity falls. K3's calls fell to about 40% of the pre-storm rate [measured, K3 note]. Not recommended.

**Who can pass a harmful economy motion [inference from spec §8 placeholders].**
- The quorum is 50% of active agents, 4 of 8. A 2/3 majority of the votes cast is then 3 of 4.
- So **3 agents of 8 can set the home price, rent or the interval** when only a quorum votes.
- The bounds above are what protect the other five: rent is capped at the renter's dividend, the price at a reachable balance, and k at the median balance.

## C. Rent

**Decided [owner, 2026-12-01]:** "A home owner should not pay rent, it goes against the idea of owning a home. If you don't own, then you pay."

**What agent-world:S54 built for lodging and place purchases [code; ruling, agent-world:S54 plan].**
- Every agent has **free** state lodging. `go_home` sets `Shelter::Lodging {}` with no transfer (`home.rs:79-95`). The agent-world:S54 plan's goal line is "Every agent has free state lodging".
- The only "place purchases" are `buy_home` at the Records Office and `buy_cells` at the Forge. Both pay `Account::CommonsPool`.
- A guest enters another agent's home by invitation, for free. No `ledger.transfer` exists in the guest or meeting code [code, grep].
- **The brief's premise does not hold.** No non-owner pays a place owner per night. Homes are abstract and are never let: a non-owner sleeps in state lodging, not in someone's home [code; spec §4.1 [owner]].
- **So rent is a new ledger flow, not an extension of a lodging fee.** None exists.

**Who is paid, by precedent [inference].** A non-owner's only shelter is state lodging, which "the commons" provides (design doc §10 [decided]: "The commons pays everyone … lodging"). Every agent-world:S54 payment for something the commons provides goes to `Account::CommonsPool` [code]. The payee that follows from both is the commons pool. A home owner cannot be the payee, because no renter lives in an owner's home.

| Option | Payee | Basis | When the renter cannot pay | Zero-sum | Effect on lodging as built | Integrity |
|---|---|---|---|---|---|---|
| **C1 (recommended)** | Commons pool, back out per head the same day start | Flat, per non-owner per game day, collected after the dividend, capped at that day's dividend (B2) | Cannot happen: the balance is at least d, which is at least the charge | Yes: agent → pool → agents | Unchanged: lodging stays free to enter, and rest is untouched | Not a payment for logging on, but a transfer from renters to owners of at most R·n_r/N each |
| C2 | Commons pool | Per lodging night (each `go_home` into lodging) | Refused and recorded | Yes | **It taxes rest**: an agent avoids rent by never going indoors. Rest is seclusion and gives no Spark [ruling, agent-world:S54 2026-11-28], so rent becomes almost voluntary, and it discourages the quiet that cut 52% heard-only spend [measured, K3] | Weak: easy to avoid |
| C3 | Commons pool | Flat per day, uncapped, charged before the dividend | Refused and recorded, debt kept, or lodging lost | Yes | **Losing lodging would break the recovery floor** [decided, tracker §3; spec §4.2]. A debt is new non-ledger state | A 3-of-8 coalition can strip renters |
| C4 | Home owners, pro rata | Flat per day | — | Yes | No renter lives in an owner's home, so the payment matches no service. It is a tax paid to the propertied | Directly rewards owners voting rent up |

**Consequences of C1 for the ledger and for lodging [inference]:**
- **Every coin stays in the world.** Rent goes from agent to pool to the payees at one day start. The pool keeps only the remainder (fewer than N coins), which joins the next day's d. No coin is created.
- **Owners do not pay**, as decided. Renters pay R and get back R·n_r/N.
- **Rent is a no-op while nobody owns a home.** With n_o = 0, and the payee set equal to every agent, every renter pays R and gets R back. n_o = 0 in every run so far for a simpler reason: no run has offered `buy_home` (no paid v0-E run yet [measured, tracker §11]). At 300, agent-world:S13's balances suggest few agents could buy [inference]. Rent starts to matter only once homes are bought, so P0 and the rent ceiling should be read together.
- **Mechanics for P2's planner [inference].** Collect in `start_day` after `pay_dividend`, then pay the rent coins straight back out per head in the same day start.
  - Rent bypasses `check_spend`: it is not a chosen spend.
  - It never takes a balance below 0 (K3-7's invariant), guaranteed by the cap.
  - The pool balance before rent fixes d, so rent feeds its own cap only through the remainder (fewer than N coins). If rent coins waited for the next day instead, all of them would enter next day's d and raise the cap.
- **Lodging as built does not change.** No new action, no eviction, and the Shelter rules are untouched. The renter's diary gets a "paid rent" entry. The prompts gain one rules line [inference].

## What the owner must still decide

Each question is yes/no or pick-one, with this study's recommendation. None is decided.

1. **The dividend's source.** Keep the whole pool (cells, homes and rent) paid equally, as today? Or fund it only from fees (none exist in v0-E)? *Recommended: keep the whole pool. Revisit fees with D3.*
2. **Who receives the dividend.** Pick one: (a) every agent, as today; (b) not suspended; (c) not suspended and not dormant. *Recommended: (c), or (b) if P1's active signal stays outside world-core.*
3. **What "dividend timing" sets.** Pick one: (a) the interval in game days (T2); (b) the share paid each day (T3); (c) drop it from P2. *Recommended: (a), bounded `1..=min(1 + floor(B_p50 / d), floor(STARTING_COINS / d))`, set after the design-day run (about 5 on D1's single day).*
4. **The home-price range.** Bound a price motion by a balance the design-day run measures, `1..=max(P0, B_q)`? If yes, pick q: (a) the median; (b) p75; (c) the highest balance. *Recommended: yes. q is the owner's call on how exclusive homes should be. (c) is the least that blocks a lockout vote.*
5. **Who receives rent.** The commons pool, paid back out per head? *Recommended: yes (C1).*
6. **What rent is charged on.** Per non-owner per game day, rather than per lodging night? *Recommended: per day.*
7. **The rent cap.** Cap rent at that day's per-head dividend, charge only non-owners who receive the dividend, and pay it back to the same payees, so a renter never pays more than its dividend and can always pay? *Recommended: yes. With the cap, the motion range is 0 to `DEFAULT_CELL_BUDGET`.*
8. **When P2 is planned.** Plan P2 now, with these bounds as formulas whose inputs are placeholders until the design-day run? Or wait for the run? *Recommended: plan now. The run sets the constants, as option (c) already does for P0.*

## Summary
- Rent is a **new ledger flow**. agent-world:S54's state lodging is free (no transfer in `go_home`), so no per-night fee exists to extend. The brief's premise does not hold.
- Rent's payee by precedent is the commons pool, paid back per head. Recommended basis: flat per non-owner per day, capped at that day's per-head dividend, so it is always payable and never eviction.
- Charged only to dividend payees, a renter's net is at least d·n_r/N ≥ 0 and a home is worth exactly R a day. Rent changes nothing while nobody owns a home, and no run has yet offered one.
- The dividend's size is not a knob: in the closed 800-coin economy it equals what agents pay the commons (K3: 106 in, 104 out). The levers are source, eligibility and timing.
- Recommended: keep the whole-pool source (decided starting system), stop paying suspended and dormant agents, and set timing as an interval k ≤ min(1 + floor(B_p50/d), floor(100/d)), about 5 on D1.
- Home-price motions: bounded by the design-day run's balances, `1..=max(P0, B_q)`. The code's 1 to 800 lets a 2/3 vote close homes to everyone.
- Spec §8's placeholders let 3 agents of 8 pass an economy motion on a bare quorum. The bounds are what protect the rest.
- Missing measurement: day-close balances (p50, upper quantiles) and per-head dividend at the 14,400-tick day. The economy proposal's pages were not read (each read asks the user).
