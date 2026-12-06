# Backlog and ledger writes without the orchestrator (agent-world:S36), and other orchestrator spend

**Date:** 2026-11-28 · **Status:** study, not a decision. Every "proposal" here is for the owner and the agent-world:S36 planner. · **For:** agent-world:S36 (parent agent-world:S34)

**Scripts:** [scripts/classify.mjs](scripts/classify.mjs) puts every orchestrator tool call of 14 `/step` windows into a category and sums each turn's own usage. It writes [scripts/out.json](scripts/out.json).
[scripts/checks.mjs](scripts/checks.mjs) checks the cache TTL bucket, the gaps before wait-only turns and the advisor models. [scripts/growth.mjs](scripts/growth.mjs) runs the repo's own `lib/orchestrator-measures.mjs` on the same windows. Both read only `~/.claude/projects/-home-lestairon-projects-agent-world/*.jsonl` and git, and print numbers only: script code is read in memory to classify a call and is never written out.

## Short answer

- **Own-turn mechanical writes cost 4.86 dollars over 14 steps.** That is 13.3% of the orchestrator's 36.58 dollars without advisor passes, or 11.1% of 43.82 with them. These are 141 of 1062 turns (13.3%), and every call in them only edits the backlog or ledger, regenerates the index, runs `backlog-check` or commits.
  - 3.58 dollars of it is input: almost all cache reads of the whole context, about 170k tokens on average at these turns.
  - 1.28 dollars is output: the edit code and any thinking.
  - Per step the share runs from 6.7% (agent-world:S32) to 31.1% (agent-world:S27). The median is 13.4%.
- **Another 141 turns write while doing other work** (a spawn, a brief, `validate-plan`, a read) in the same script. Those writes are piggybacked. Their only extra cost is the output tokens of the edit code. Mechanical statements are 12.4% of all orchestrator script code (101k of 818k characters), about 28k output tokens, so about 0.28 dollars at the Sonnet price, plus thinking that could not be split out.
- **Estimated agent-world:S36 saving: 1.2 to 4.5 dollars over these 14 steps, or 0.09 to 0.32 dollars per step.** That is 3% to 12% of the orchestrator, and about 0.6% to 2% of a whole step (median step about 15 dollars with tasks, planner and reviews, from the 2026-11-27 study). Section 3 shows the arithmetic.
- **The case against:** the saving is real but small in dollars. It is far below what agent-world:S35's cost marks can see: a step's cost must fall about 50% to show (2026-11-27 study, section 5). agent-world:S36's effect has to be measured by a direct count (section 5), not by the bootstrap. The stronger argument for the command is correctness, since fixed forms are written by code instead of by hand. This study did not measure that (section 6).
- **Other spend, ranked by what could be saved:**
  1. **Wait-only turns:** 256 turns, 5.94 dollars (16.2%). They are short-gap Polls (237 of them come under 5 minutes after the turn before), not spawn-wait timeouts. The saving is unverified.
  2. **Printed script results carried in context:** 449k tokens, about 2.8 dollars carried (7.6%).
  3. **Agent returns carried in context:** 269k tokens, about 1.7 dollars. This belongs to agent-world:S38.
  4. **Lane, split and catch-up text in the step skill:** 4.2k tokens that none of the 14 steps used, about 0.44 dollars. The rest of the about 62k fixed prefix, about 6.6 dollars, is the base cost of any turn and cannot be saved by `/step`.

## 1. What was measured, and how

- **Population.** The orchestrator windows of agent-world:S32, agent-world:S27, agent-world:S31, agent-world:S28, agent-world:S29, agent-world:S30, agent-world:S26, agent-world:S43, agent-world:S44, agent-world:S47, agent-world:S45, agent-world:S46, agent-world:S48 and agent-world:S35 (all closed; agent-world:S17 to agent-world:S25 have no orchestrator transcript left, per the 2026-11-27 study, section 1.4).
- **Window.** Each window starts at the first orchestrator turn whose REPL code runs `git worktree add .worktrees/<id>-`. It ends 3 minutes after the last `backlog(<id>)` or `Merge step/<id>-` commit on `main` (git log). A turn inside two windows (agent-world:S44 and agent-world:S47 share session 7cb09ba3) goes to the step that started later.
- **Usage.** The usage of each turn's own pass (`ownUsage` from `.claude/tools/lib/transcript-measures.mjs`, which leaves advisor passes out). It is priced at the list prices of `docs/studies/2026-11-24-cache-health/scripts/cost.mjs`, with 1-hour cache writes at the 1-hour rate. Advisor passes are priced apart, from `usage.iterations`.
- **Categories.** Each REPL call's code is matched against fixed patterns:
  - `spawn` (an `Agent(` call) and `wait` (spawn-wait without a spawn, or a lone `Poll`);
  - `item-edit`, `ledger-write`, `index-regen` (`backlog-check.mjs` without `--check`), `backlog-check` (`--check`) and `commit` (`git commit` or `git merge --no-ff`);
  - `measures`, `validate-plan`, `brief-package` (task-brief, review-package, context-pack), `resume`, `worktree`, `read` and `other`.
- **Helpers.** The orchestrator defines helpers in one script and calls them in later ones (in these sessions: `spawnImpl`, `waitFor`, `record`, `under`, `taskLine`, `addAttempt`, `renderLedger` and others). Each helper takes the categories of its own definition's body.
- **Own turn against piggybacked.** A call is **MECH** when every category it hits is one of item-edit, ledger-write, index-regen, backlog-check or commit (a read beside them is allowed). It is **MIXED** when it hits one of those and some other work too. A turn is an **own-turn write** when all its calls are MECH: it is a round trip made only to write. A turn with a MIXED call is **piggybacked**.
- **Splitting a turn.** A `Poll` beside another call in the same turn only collects that call's result, so the turn is classed by the other call. A turn with several calls splits its cost evenly among them, for the category totals only. The own-turn figures use whole turns.
- **Reconciliation with the repo's readers.**
  - **Turn counts** agree with `orchestratorMeasures` (growth.mjs, same windows) for 11 of 14 steps. agent-world:S44 (98 against 104), agent-world:S29 (70 against 67) and agent-world:S48 (75 against 67) differ because of the overlap rule above.
  - **Dollars,** for all 12 steps `steps.csv` holds (classify's dollars plus advisor dollars, against `orch_usd` from the 2026-11-27 study):

| step | turns here / steps.csv | $ here | $ steps.csv | ratio | advisor $ here / steps.csv |
|---|---|---|---|---|---|
| agent-world:S32 | 92 / 89 | 5.04 | 4.97 | 1.01 | 0.94 / 0.94 |
| agent-world:S27 | 79 / 75 | 2.68 | 2.55 | 1.05 | 0.35 / 0.35 |
| agent-world:S31 | 180 / 172 | 6.33 | 6.08 | 1.04 | 1.22 / 1.22 |
| agent-world:S28 | 65 / 62 | 2.40 | 2.34 | 1.03 | 0.78 / 0.78 |
| agent-world:S29 | 70 / 62 | 1.68 | 1.41 | 1.20 | 0.00 / 0.00 |
| agent-world:S30 | 63 / 57 | 1.74 | 1.57 | 1.11 | 0.00 / 0.00 |
| agent-world:S26 | 86 / 81 | 4.22 | 4.06 | 1.04 | 0.39 / 0.39 |
| agent-world:S43 | 58 / 55 | 1.97 | 1.89 | 1.04 | 0.76 / 0.76 |
| agent-world:S44 | 98 / 88 | 5.62 | 5.08 | 1.11 | 0.61 / 0.61 |
| agent-world:S47 | 37 / 28 | 1.49 | 1.12 | 1.32 | 0.00 / 0.00 |
| agent-world:S45 | 49 / 45 | 1.25 | 1.15 | 1.09 | 0.00 / 0.00 |
| agent-world:S46 | 50 / 45 | 3.11 | 2.23 | 1.40 | 1.40 / 0.70 |

  - The ratios run from 1.01 to 1.40 (median 1.07). Every step has 3 to 10 more turns here. The window here ends 3 minutes after the last `backlog(<id>)` commit, so it holds the closing commit and the owner-answer turns. `steps.csv` ends at the merge.
  - The outliers have named causes. agent-world:S47 (1.32) starts inside session 7cb09ba3 at a 349k context after agent-world:S44, so each of its extra turns is dear. agent-world:S29 (1.20) has 8 extra closing turns. agent-world:S46 (1.40) has a second Opus advisor call after its merge: both of its advisor passes name `claude-opus-5-5` (scripts/checks.mjs), so the pricing is not at fault, only the window.
  - Advisor dollars agree to the cent for the other 11 steps.
  - **agent-world:S35 against its own `measures.csv` orchestrator row** (close-measures, window ending before the close-out commit): cache write 105.5k against 96.9k, cache read 8.63M against 7.68M, output 33.5k against 29.9k, dollars 1.62 against 1.45. The extra 11% is the close-out commit, the merge and the closing turns, which close-measures cannot see because it runs before them.
  - **Advisor dollars** are left out of every share in this study. The with-advisor total (7.23 dollars, 43.82 with the rest) holds agent-world:S46's post-merge advisor call (0.70). Leaving it out gives 6.53 and 43.12, and the with-advisor own-turn share becomes 11.3% instead of 11.1%.
- **Cache health.** Over the 14 windows, cache writes are 3.31M tokens against 158.2M of cache reads. Every orchestrator cache write is in the 1-hour bucket (`ephemeral_1h_input_tokens` 3.27M, 5-minute 0; scripts/checks.mjs). The cache survives waits under an hour, so a turn's cost is mostly the read of its whole context.
- **Classifier precision, by hand.** 20 random MECH calls and 20 random MIXED calls (`--sample`) were labelled by hand.
  - **MECH: 17 of 20 correct.** Wrong: a call that also ran a task through a helper not seen as a spawn, a test-file edit by the orchestrator, and an item read.
  - **MIXED: 18 of 20 correct.** Wrong: one close-out that was all mechanical (a worktree remove beside it), and one spawn whose prompt only names `backlog-check`.
  - **Sensitivity.** Before the Poll-pairing rule (a `Poll` beside another call goes with that call), the own-turn count was 72 turns, not 141. The headline depends on that rule, which is correct for the harness: the `Poll` only collects the other call's result. Take the own-turn count as about ±15%.

## 2. Where the orchestrator's tokens go

Category totals, 14 steps, 1062 turns, 36.58 dollars without advisor passes. Turns are counted fractionally when a turn has calls in several categories.

| category | turns | dollars | share | cache write tok | cache read tok | output tok |
|---|---|---|---|---|---|---|
| read (status, reports, plans) | 139 | 7.34 | 20.1% | 1.03M | 21.2M | 111k |
| wait (spawn-wait re-runs, lone Poll) | 308 | 7.03 | 19.2% | 0.53M | 45.3M | 36k |
| MIXED (a write piggybacked on other work) | 141 | 5.63 | 15.4% | 0.31M | 23.4M | 202k |
| MECH (own-turn mechanical write) | 142.5 | 4.90 | 13.4% | 0.29M | 24.4M | 129k |
| spawn (prompt built and Agent called) | 150 | 4.67 | 12.8% | 0.26M | 21.1M | 151k |
| resume (step-resume after a break) | 6 | 1.88 | 5.1% | 0.45M | 0.2M | 6k |
| other | 67 | 1.84 | 5.0% | 0.17M | 8.2M | 32k |
| brief / package | 38 | 1.02 | 2.8% | 0.11M | 3.7M | 21k |
| text only (talking to the owner) | 23 | 0.83 | 2.3% | 0.03M | 4.6M | 25k |
| measures | 17 | 0.68 | 1.9% | 0.04M | 3.2M | 19k |
| validate-plan | 17 | 0.42 | 1.2% | 0.03M | 1.9M | 10k |
| the rest (Bash, worktree, MCP, ask) | 12 | 0.34 | 0.9% | | | |

Fresh (uncached) input is 2.2k tokens in all: nil.

Per step. "Own-turn" is the turns whose every call is MECH. "Runs" counts the groups of consecutive own-turn writes. "Ctx" is the mean context at those turns.

| step | turns | orch $ | advisor $ | own-turn writes | runs | ctx | own-turn $ | share | piggybacked turns | wait-only turns | wait-only $ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| agent-world:S32 | 92 | 4.11 | 0.94 | 6 | 3 | 230k | 0.28 | 6.7% | 8 | 21 | 0.56 |
| agent-world:S27 | 79 | 2.33 | 0.35 | 21 | 15 | 174k | 0.72 | 31.1% | 9 | 18 | 0.36 |
| agent-world:S31 | 180 | 5.11 | 1.22 | 14 | 10 | 150k | 0.49 | 9.6% | 20 | 53 | 1.01 |
| agent-world:S28 | 65 | 1.62 | 0.78 | 13 | 11 | 133k | 0.35 | 21.9% | 11 | 15 | 0.32 |
| agent-world:S29 | 70 | 1.68 | 0.00 | 10 | 4 | 112k | 0.23 | 14.0% | 1 | 19 | 0.41 |
| agent-world:S30 | 63 | 1.74 | 0.00 | 8 | 4 | 156k | 0.31 | 17.7% | 12 | 14 | 0.29 |
| agent-world:S26 | 86 | 3.83 | 0.39 | 13 | 9 | 216k | 0.46 | 11.9% | 15 | 19 | 0.53 |
| agent-world:S43 | 58 | 1.21 | 0.76 | 9 | 7 | 107k | 0.22 | 18.2% | 13 | 12 | 0.17 |
| agent-world:S44 | 98 | 5.01 | 0.61 | 11 | 8 | 269k | 0.54 | 10.7% | 27 | 21 | 0.65 |
| agent-world:S47 | 37 | 1.49 | 0.00 | 5 | 4 | 176k | 0.16 | 10.9% | 4 | 6 | 0.13 |
| agent-world:S45 | 49 | 1.25 | 0.00 | 6 | 2 | 130k | 0.16 | 13.1% | 1 | 12 | 0.25 |
| agent-world:S46 | 50 | 1.71 | 1.40 | 6 | 2 | 129k | 0.23 | 13.6% | 4 | 15 | 0.33 |
| agent-world:S48 | 75 | 3.89 | 0.79 | 8 | 5 | 284k | 0.40 | 10.2% | 10 | 16 | 0.56 |
| agent-world:S35 | 60 | 1.62 | 0.00 | 11 | 9 | 158k | 0.31 | 18.8% | 6 | 15 | 0.37 |
| **all** | **1062** | **36.58** | **7.23** | **141** | **93** | | **4.86** | **13.3%** | **141** | **256** | **5.94** |

- **Per-step share,** sorted: 6.7, 9.6, 10.2, 10.7, 10.9, 11.9, 13.1, 13.6, 14.0, 17.7, 18.2, 18.8, 21.9, 31.1%.
- **Own-turn writes come in short runs:** 141 turns in 93 runs, 1.5 turns each. Most are close-out and merge bookkeeping, plus a cost or Attempts row written after a review returned, in a turn of its own.
- **Half the write activity is already piggybacked:** 141 own-turn against 141 piggybacked turns. The step skill already asks for batching ("one script gathers the reads and tool runs the next decision needs", SKILL.md section 0). Where the orchestrator followed it, a write cost only its code.

## 3. The agent-world:S36 saving, with the arithmetic

Assumptions: Sonnet orchestrator prices, and the cache behaviour measured above.

- **Cost of one own-turn write:** 3.58 / 141 = 0.0254 dollars of input, plus 1.28 / 141 = 0.0091 dollars of output.
- **Low estimate.** The command still needs one call per run, made in its own turn: 141 − 93 = 48 turns go, so 48 × 0.0254 = 1.22 dollars. Output falls from hand-written edit code to one command line per run, about 30% of 1.28, so 0.38 dollars. Total **about 1.6 dollars over 14 steps (0.11 per step, 4.4% of orchestrator)**. With no output saving at all, it is 1.2 dollars.
- **High estimate.** Every write is folded into the script that was running anyway: the spawn-wait script records the cost row, the Attempts row and the `Task N:` line, and the close-out script does all of close-out. All 141 turns go (3.58 dollars), and 70% of their output (0.9 dollars). Total **about 4.5 dollars (0.32 per step, 12.3%)**.
- **Piggybacked writes:** at most another 0.2 dollars (70% of 0.28), from the shorter code.
- **Carry:** the 101k characters of mechanical code stay in context for later turns. About 28k tokens × about 35 later turns × 0.1 per million is 0.10 dollars in all. Negligible.
- **Against the whole pipeline:** a median step costs about 12.60 dollars for tasks, planner and reviews, plus about 2.3 for the orchestrator (2026-11-27 study, section 7). 0.11 to 0.32 dollars a step is 0.7% to 2.1%.
- **What decides low or high** is not the command alone. It is whether the skill text makes the orchestrator call it inside the scripts it already runs (proposal, section 5).

**Haiku for edits that need wording: no saving found.** Proposal: none in agent-world:S36.
- An orchestrator turn that spawns Haiku and waits for it costs the same round trip, about 0.025 dollars, as writing the line itself.
- The orchestrator must also pass the wording's inputs.
- Haiku pays only where the wording comes from files the orchestrator does not hold. The candidate is drafting `## Deferred` records from `branch-review.md` minors and the ledger's carried bullets at close-out. That is one spawn a step.
- Not measured: how many tokens of review text the orchestrator reads today to write those records. The 2.7k-character Deferred section of the skill shows the rules a drafter would need. This is a deferral, not an agent-world:S36 item.

## 4. The fixed-form edits

Taken from `.claude/skills/step/SKILL.md` on main at 422caa2. Section numbers are the skill's. "Wording" means a person or model must compose text.

| # | file | form | inputs | wording? |
|---|---|---|---|---|
| E1 | item frontmatter | `status:` planned → in-progress (2.6), built (6), closed (7); `plan:`, `branch:` (2.6); `commit:` (7); `split:` set (2.7) or removed (2.9) | id, field, value | no |
| E2 | item `## Evidence` | close-out line: date, commit range, link to ledger `progress.md` (6) | id, range, ledger | no |
| E3 | item `## Evidence` | measures line: date, step-measures `--evidence` output, link (section 0 **Measures.**); agent-world:S19 copy for agent-world:S9's first child | id, tool output | no |
| E4 | item `## Evidence` | merge line (7); parent `- <date> — closed with its last child; children <ids>` with walk-up to the top (7) | id, merge sha | no (the tree is in the files) |
| E5 | item `## Evidence` | owner answer appended to the step's evidence line (8); split-from line on new children (2.10) | id, answer text | the owner's answer, copied |
| E6 | item `## Decisions` | `- <date> — ruling — <what>; why: <reason>; cost if wrong: <cost>` (3, at the cap, amendment) | id, what, why, cost | **yes**: the orchestrator composes the three fields; the command places them |
| E7 | item `## Decisions` | owner lines: plan it whole (2.9), split approved (2.10) | id, version, proposal path, child ids | no |
| E8 | item `## Deferred` | `state: <date> — taken by <id>` and `left by: <date> — <id> — <reason>` from the plan's `## Deferred records` lines (6) | plan path, step id | no: reason copied from the plan line |
| E9 | item `## Deferred` | new record `- <id>-D<n> — <what>` with from, touches, rule, state (6) | id, what, from, touches | **yes** for what and touches; the id, state and placement are fixed |
| E10 | item `## Scope` | `Change under test: <what>` (6, agent-world:S34 children) | id, text | short wording |
| E11 | new child items | template from the split proposal (2.10) | proposal, version | no |
| E12 | `progress.md` cost table | `\| <step> \| <agent> \| <model> \| <tokens> \| <n> s \|` (4.4) | unit, agent, model, final context, seconds | no: all from the spawn result |
| E13 | `progress.md` task lines | `Task N: complete (commits a..b, review approved: task-N-review.md)`; `Task N: superseded by M, K` | n, range | no |
| E14 | `progress.md` `## Attempts` | `\| T<n> \| <try> \| <kind> \| <fault> \| <prep> \| <why> (<review>) \|` | task, try, kind, fault, prep | `why` is one line (it can be the review's first finding) |
| E15 | `progress.md` `## History` | `- <date> <HH:MM> <unit> <event>: <why> (<source>)` for the 8 named events | unit, event, source | `why` is one line; `report lost`, `prep discarded`, `catch-up` and `measures not recorded` are fixed |
| E16 | `progress.md` `## Measures` | step-measures output pasted, then `- text in force: <sha>` and `- owner: not asked`; later `owner: <yes\|no>` (0, 8) | tool output, git | no |
| E17 | `progress.md` `## Summary` | five lines in implementer.md's form (6) | reviewed task summaries | **yes** (judgment) |
| E18 | `.claude/backlog.md` | `backlog-check.mjs --root <wt>` in write mode after every item edit | root | no (already a command) |
| E19 | commits | `git add <paths>` and commit with the section's message | paths, message | short message; most are fixed (`backlog(<id>): owner answer`, `backlog(<id>): closed, merged as '<sha>'`) |

- **Fixed (12):** E1 to E4, E7, E8, E11 to E13, E16, E18 and E19.
- **Fixed except for one line of wording (4):** E5, E10, E14 and E15.
- **Need judgment (3):** E6, E9 (its what and touches) and E17.

## 5. Proposal: agent-world:S36's spec and scope

**The command (proposal).** `.claude/tools/backlog-write.mjs`, with its logic in `.claude/tools/lib/backlog-write-*.mjs`, reusing `lib/backlog-parse.mjs`, `backlog-render.mjs`, `backlog-rules.mjs`, `deferred-records.mjs` and `ledger-blocks.mjs`.
- `item <id> --set field=value …` (E1)
- `evidence <id> --line <text>`, plus fixed variants `--closeout <range> --ledger <dir>` and `--measures <ledger>` (E2, E3, E5)
- `decision <id> --ruling --what … --why … --cost …`, or `--owner <text>` (E6, E7)
- `deferred <step> --from-plan <plan>`, which applies every taken and left line (E8); `deferred <id> --add --what … --from … --touches …`, which picks the next `D<n>` itself (E9); `deferred <rec> --dismiss <reason>`
- `close <id> --commit <sha>`, which closes, adds the evidence line and walks up the parents (E4)
- `ledger <dir> cost|task|attempt|history|measures|owner …` (E12 to E16)
- `batch <json file or ->`, which takes many of the above at once
- `--root <worktree>`, and `--commit <message> [--paths …]`, which regenerates `.claude/backlog.md` and commits exactly the files it changed plus the named paths (E18, E19)

**The contract.** Silent with exit 0 on success. On failure, one JSON line `{"op":…,"file":…,"error":…}` and exit 1; exit 2 for a usage error.
- All edits of a call are applied in memory first.
- The index is rendered and `backlog-rules`/`deferred-rules` are run on the result before anything is written. A failing rule writes nothing.
- This is how it "keeps `backlog-check` happy": the same parser and rules, run before the write rather than after. `backlog-check.mjs --check` must exit 0 after every successful call (an acceptance test).

**The skill text.**
- Each hand-edit instruction in `SKILL.md` (2.6, 2.7, 2.9, 2.10, 3, 4.4, Attempts, History, Measures, 6, 7, 8) becomes one command line.
- One added sentence: the write goes in the script that was already running (the spawn-wait script after a return, the close-out script), never in a turn of its own. Without it, only the low estimate is reached.
- Expect a smaller skill too: the form specifications move into the tool and its tests. Not measured; it is a side effect, not the change under test.

**Allowlist.**
- The step skill's `allowed-tools` must gain `Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-write.mjs *)`. That is an agent-world:S36 change to the skill frontmatter.
- If `--commit` runs git inside the tool, the per-command `git add`/`git commit` patterns no longer guard those commits. The owner should know this before choosing `--commit`. The alternative is that the tool prints nothing and the orchestrator commits in the same script.

**Stays with the orchestrator:** E6's three fields, E10, E15 and E14's `why` line, E17 the step summary, and the commit messages that are not fixed. The orchestrator passes them as arguments.

**Deferred (proposal):**
- a Haiku drafter for E9 from review files (section 3);
- moving E12 into spawn-wait itself (it could write the cost row when it reads the return);
- I25, progress.md rebuilt from files (agent-world:S40 is that item).

**Acceptance checks (proposal):**
1. A test per subcommand: output byte-equal to the SKILL.md form on a fixture item and ledger.
2. A failure leaves every file untouched and prints one JSON line.
3. Success prints nothing.
4. `backlog-check --check` exits 0 after a scripted run of a whole step's writes, from 2.6 to 8, on a fixture.
5. With `--commit`, the item edit, the regenerated `.claude/backlog.md` and the work they record land in one commit (CLAUDE.md: "A change to a backlog item, and the regenerated index, belong in the same commit as the work they record").
6. `validate-plan` and the tool tests pass (`node --test '.claude/tools/tests/*.test.mjs'`).

**How to measure it.**
- `Change under test: backlog and ledger writes through backlog-write.mjs`.
- agent-world:S35's `measures.csv` cost marks cannot see a 3% to 12% orchestrator change (2026-11-27 study, section 5). Use a direct count instead: re-run `scripts/classify.mjs` with the new step added to `STEPS`.
- The marks: own-turn write turns per step (baseline median 9.5, range 5 to 21) and their dollars (baseline median 13.4% of the orchestrator).
- Target (proposal): a median of 3 or fewer own-turn write turns over the next five steps, with no step's `backlog-check` failing.
- The `measures.csv` orchestrator row (turns, dollars) is reported beside it, not judged.

## 6. Other token spend, ranked by measured size

| # | finding | evidence | proposed fix | rough saving | risk | home |
|---|---|---|---|---|---|---|
| O1 | **Fixed prefix read on every turn** (base cost; only the text move is a saving, so it ranks below O2 to O4) | Context at the window's first turn: 51.8k to 92.7k tokens in the 12 fresh sessions (agent-world:S47 and agent-world:S48 started inside a continued session). About 62k × 1062 turns × 0.1 per million = **about 6.6 dollars (18%)**. The step skill is 50,809 characters, about 14.1k tokens (1.5 dollars over the 14 windows); its Lanes (6,752), Catch-up (3,503), split 2.7–2.10 (4,040) and lane parts of 8 (663) are 14,958 characters, about 4.2k tokens, used by none of the 14 steps | Move lanes, catch-up and split text into a file read only when the step is a lane or a split (proposal) | 0.44 dollars over 14 steps (1.2%) for the move; the rest of the prefix (system, tools, CLAUDE.md, memory) is outside `/step` | low: the text is read when needed | **new** |
| O2 | **Wait-only turns** | 256 turns with only a `Poll` or a spawn-wait re-run, **5.94 dollars (16.2%)**, about 0.9 per agent return (287 returns, growth.mjs). The gap before each, from the turn before it (scripts/checks.mjs): 156 under 60 s, 81 at 60–300 s, 13 at 300–590 s, 0 at the 600 s timeout, 1 over. So they are **not** spawn-wait timeouts (SKILL.md 4, `.timeout(600000)`). They are short Polls: answers to agent notifications, or waits after a dispatched script | Proposal, unverified: find what starts the short-gap Polls (a notification for an already-handled spawn needs no `Poll`, as SKILL.md 4 says), and end the turn instead. A longer spawn-wait would not remove them | **unverified**: a notification may still need a turn of some kind, which costs the same read; at most about 5.9 dollars, likely much less | none to integrity | **new** (agent-world:S32's turns-per-return trigger counts it) |
| O3 | **Printed results carried** | 449k tokens of printed script results over 14 steps (orchestrator-measures `printedTokens`, 10k to 64k per step). Carry about 449k × (2.5 write + about 37 later turns × 0.1) per million = **about 2.8 dollars (7.6%)** | Print hygiene already exists (SKILL.md section 0); agent-world:S36's silent contract removes write output; a check that flags results over N tokens | part of 2.8 | none | partly agent-world:S36, rest **new** |
| O4 | **Agent returns carried** | 269k tokens of returns, about 1.7 dollars carried; 15 to 41 returns per step | Shorter returns from reviewers | part of 1.7 | review quality: the orchestrator decides from returns, so measure before cutting | **agent-world:S38** |
| O5 | **Advisor in the orchestrator** | 7.23 dollars over 14 steps, 16.5% of orchestrator dollars with advisor; 0 in five steps, 1.40 in agent-world:S46 | Advisor only at small context (I63 in the 2026-11-26 study) | not computed | rulings without a second opinion | **agent-world:S39** (routing) or new |
| O6 | **Own-turn status reads** | read category: 139 turns, 7.34 dollars (20.1%) | Fold reads into the script of the next action (already in SKILL.md section 0); `backlog-write` returning nothing also removes some read-back checks | not computed: how many reads were re-reads is not classified | none | partly agent-world:S36 |
| O7 | **Resumes on a cold cache** | 6 resume turns, 1.88 dollars (5.1%), 450k cache-write tokens | none cheap; owner pauses cause them | — | — | note only |

- **Not measured here, and belonging to the other children:** plan and brief sizes (agent-world:S37), reviewer prose and re-reads of big diffs (agent-world:S38), and model choice per task (agent-world:S39). All three are subagent-side costs. This study read only the orchestrator's transcripts.
- **Unattributed growth** is about half of each step's context growth (growth.mjs `unattributed`, for example agent-world:S44 124k of 278k). The repo's reader does not explain it. The likely parts (thinking, harness notices) are not split out.

## 7. What could and could not be measured

- **Measured:** turns, the four token kinds and list dollars per category and per step, for 14 orchestrator windows. Also own-turn against piggybacked writes, runs, context size at the write turns, printed and returned tokens (through the repo's own reader), and skill section sizes.
- **Heuristic:**
  - The categories come from patterns on script code, with helper functions resolved by their definition. A pattern miss moves a call between MECH, MIXED and read. Spot checks of the MECH, MIXED, read and other labels were made by eye during the build and not counted.
  - The shares of a turn with several calls are split evenly.
- **Not run:** `step-measures.mjs` itself. The reconciliation is against `lib/orchestrator-measures.mjs` (through growth.mjs), `steps.csv` and agent-world:S35's `measures.csv`.
- **Not measured:**
  - Thinking tokens per category (they are inside output);
  - how many write errors the hand edits made and their fix cost, which is the correctness case for agent-world:S36;
  - the review-file tokens a Haiku drafter would save;
  - subagent-side spend;
  - agent-world:S17 to agent-world:S25 (orchestrator transcripts lost).
- **Assumed:** Sonnet list prices of 2026-11-24 and the 3.6 characters per token of `orchestrator-measures.mjs`. Also that a folded write keeps the cache behaviour of today's turns.

## How to rerun

~~~sh
node docs/studies/2026-11-28-backlog-writes/scripts/classify.mjs --json docs/studies/2026-11-28-backlog-writes/scripts/out.json
node docs/studies/2026-11-28-backlog-writes/scripts/growth.mjs
node docs/studies/2026-11-28-backlog-writes/scripts/checks.mjs      # TTL buckets, wait gaps, advisor models
~~~

`classify.mjs --sample <label>` prints the code shapes behind a label to the terminal, for spot checks. Do not paste them into a study.

All three need the transcripts. They will be pruned at about 30 days (2026-11-27 study, section 1.4), after which `out.json` is the record.
