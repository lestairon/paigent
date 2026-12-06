# Telemetry schema, schema version 1

Generated from `telemetry_schema::TABLES`; do not edit by hand. Regenerate with `UPDATE_SCHEMA_DOC=1 cargo test -p lab schema_doc_is_current`.

An export directory holds one Parquet file per table, named `<table>.parquet`, and a `manifest.json` carrying the schema version, the build that made it (`build_id`), the run's seed, the game day's length in ticks (`ticks_per_game_day`; 0 in an export from before it was recorded), the Spark bucket cap new agents start with (`spark_cap`; 0 in an export from before it was recorded), the Spark refill per tick at 100% endowment (`spark_refill_per_tick`; 0 in an export from before it was recorded), models and prompt template versions, the tick range, the export time (`exported_at_unix`, seconds since the Unix epoch), the row count of each table, `late_records`, `ledger_coverage` and `incomplete_tables` (below). The lab writes two kinds of directory. A `day-<n>/` partition holds every table over game day `n` (ticks `n` x `ticks_per_game_day` up to the next day's first tick; day 0 starts at tick 1); it is written once calls that started in the day can no longer be running (391 ticks after the close) and written again at the end of the run if it may still have gained records. The other holds everything the lab holds: the `export` command writes it where you say, and a stop or the end of a run writes it to `held/` beside the partitions. Everything the lab holds is the whole run in a sim, but in store mode only the mirror's window: the newest 3600 ticks, so its `tick_v1` is not the run and its ticks also appear in a partition. Within a partition the tick-keyed tables (`llm_call_v1`, `tick_v1`, `ledger_delta_v1`, `message_v1`) hold the rows whose `tick` falls in the day, `day_close_v1` the close of the day, `review_v1` the items held in the day as they were when it was written, and `shock_impact_v1` the shocks that started in it. `late_records` counts call records whose start tick is in the partition's range that were recorded after the partition was first written (a partition written again); `ledger_coverage` gives the first and last tick `ledger_delta_v1` speaks for and the holes between them, as inclusive `[first, last]` tick pairs: a tick in a hole is unknown, not a tick that moved no coin (the lab attached mid-run, or lost its place and bootstrapped over it). `incomplete_tables`, present only when it is not empty, names the tables of a partition that are built from what the lab itself held in memory and may lack rows because the lab was not there for the whole day (it was restarted, or started after the day began): `day_close_v1` when the lab never took the day's close, `shock_impact_v1` when the day began before the lab did. A partition recovered with `export-day` after a restart names them; its `tick_v1` and `llm_call_v1` come from the store and are whole.

Versioning rule: adding a column keeps the schema version. Renaming, retyping or removing a column bumps it (and the table name suffix). Nullable columns are marked `nullable`; null means unknown or not applicable, never zero. A sum of `llm_call_v1.cost_micros` is a floor, not a total, when a completed call reported no cost (a null on a row whose `outcome` is not `failed`); a failed call is a known zero.

## llm_call_v1

One row per model call: who asked, why, from which budget, with which prompt template, what it cost and how it ended.

| column | type | meaning |
| --- | --- | --- |
| `agent` | uint32 | Agent id the call was made for. |
| `tick` | uint64 | World tick the call was made at. |
| `day` | uint64 | Game day of `tick`. |
| `purpose` | utf8 | Why the call was made: world_turn_persona, world_turn_money, owner_chat, narration or dream. |
| `source` | utf8 | Whose allowance paid for it: world_spark, owner_channel or dream_allowance. |
| `model` | utf8 | Model identifier the call was sent to. |
| `template_version` | utf8 | Version of the prompt template used. |
| `wake` | utf8 | JSON array of the wake reasons that triggered the call; `[]` when none. |
| `context_chars` | uint64 | Characters in the prompt context. |
| `output_chars` | uint64 | Characters in the model output; 0 when the call failed. |
| `units` | uint64 | Cost units charged by the harness meter. |
| `spark_charged` | uint64 | Spark actually deducted from the agent for this call; 0 for owner-channel and dream calls. |
| `prompt_tokens` | uint64 | Prompt tokens reported by the provider; 0 when the call failed. |
| `completion_tokens` | uint64 | Completion tokens reported by the provider; 0 when the call failed. |
| `cost_micros` | uint64, nullable | Cost in millionths of a USD. Null: the provider reported no cost for a completed call, so a sum over such rows is a floor, not a total; or the call failed (`outcome` = failed), which is a known zero and does not make a sum a floor. |
| `latency_ms` | uint64 | Wall-clock latency of the call in milliseconds; 0 when the call failed. |
| `attempt` | uint32 | Attempt number, counted from 0 by the harness. World turn: 0 is the first call and 1 the retry after an invalid reply. Owner chat, narration and dream calls: always 0. |
| `outcome` | utf8 | How the call ended, as the outcome's type tag (submitted, invalid, fell_back_idle, blocked, classify_failed, failed, ...). `classify_failed`: the reply was valid but the L1 classifier failed (error or timeout), so the text was withheld; the model is not at fault. `dropped_own_contract`: a persona request for a worker's step on its own contract, dropped before the money brain. |
| `outcome_json` | utf8 | The full outcome as JSON, including any payload such as the validation error or the transient flag. A `delegated` outcome carries the persona's typed request: `{"type":"delegated","request":{...}}`, in the request's own serde form; an export from before this field has `{"type":"delegated"}` only. |
| `error` | utf8 | Why a failed call failed, as a short class and never a body: `http <code>`, `transport`, `decode`, or `refused: not certified` (the certification gate refused the model). Empty when the call did not fail. |
| `client_key` | utf8 | The client key of the intent the call's turn submitted, which joins the call to the `intents` and `outcomes` of `tick_v1.input_json` / `outcomes_json`. Empty when the turn submitted no intent. |
| `tier` | utf8 | What kind of work the call was, from `purpose`: live (world_turn_persona and world_turn_money), narrated (owner_chat and narration) or dream (dream). |
| `cached_prompt_tokens` | uint64 | Prompt tokens the provider served from its cache, a part of `prompt_tokens`; 0 when none were reported or the call failed. |
| `reasoning_tokens` | uint64 | Tokens the model spent reasoning, a part of `completion_tokens`; 0 when none were reported or the call failed. |
| `endowment_json` | utf8 | The agent's base endowment as JSON (spark_refill_pct, integrity_recovery, resonance_recovery, social_yield_pct, skill_pct), from the world at export; the base never changes. Empty when the agent is not in the world. |
| `rejected_excerpt` | utf8 | The first 120 characters of a world-turn reply that was refused as unparseable or too long (`outcome` = invalid with that error kind in `outcome_json`). Model text: it is HTML-escaped wherever shown and is never fed to any prompt. Never kept for a moderated reply (`outcome` = blocked). Empty otherwise, and in an export from before the column existed. |
| `dropped_optional` | utf8 | The optional prompt categories a world turn's prompt left out to fit its budget, comma-joined in admission order (forge, smiths, heard, deals, recent, money, cards, beliefs, summaries, suggestions). A category the prompt never offered is not named: the forge and smiths lines are offered on the persona wake and the money wake, never on the owner chat. Empty when nothing was left out, for every call that is not a world turn, and in an export from before the column existed. |
| `spark_level` | uint64 | The agent's real Spark level when the world turn was admitted, before the money surcharge scales it. 0 for owner_chat, narration and dream calls, and in an export from before the column existed. |
| `tier_cap_chars` | uint64 | The world turn's context cap before affordability: the tier cap, the prompt ceiling and the event-only cap applied. 0 for owner_chat, narration and dream calls, and in an export from before the column existed. |
| `context_limit` | uint64 | The context the think budget chose for the world turn, before a retry hint is taken from it; the same on every attempt of a turn. Under tier_cap_chars when Spark, not the cap, limited the call. 0 for owner_chat, narration and dream calls, and in an export from before the column existed. |
| `rejected_reply` | utf8 | The whole text of a dream reply refused as unparseable or too long (`purpose` = dream, `outcome` = invalid). Model text: HTML-escaped wherever shown, never fed to any prompt. Never kept for a moderated reply. Empty otherwise, and in an export from before the column existed. |
| `home_chars` | uint64 | Characters of the home section in a world-turn prompt (part of `context_chars`). 0 for other purposes, for a world turn with no home section, and in an export from before the column existed. |

## tick_v1

The event log: one row per logged tick, with the full input the world was given and the outcomes it reported. Replaying `input_json` from the same starting world (seed, fixture) reproduces it.

| column | type | meaning |
| --- | --- | --- |
| `tick` | uint64 | World tick. |
| `day` | uint64 | Game day of `tick`. |
| `intents` | uint32 | Number of agent intents in the tick input. |
| `outcomes` | uint32 | Number of outcomes the world reported for the tick. |
| `input_json` | utf8 | The tick input as JSON: charges, intents, staff actions, flags, owner touches and event triggers. |
| `outcomes_json` | utf8 | The outcome list as JSON, in the order the world produced it. |
| `state_hash` | utf8 | The world's state hash after this tick, as the store (or the sim) computed it. Replaying `input_json` from the starting world must reproduce it. |

## ledger_delta_v1

What each tick did to the coin ledger: one row per account whose balance changed at a tick, so the rows of one tick sum to zero. A tick that moved no coin has no row. A lab attached to a run already under way holds the deltas of the ticks it saw, not of those before it.

| column | type | meaning |
| --- | --- | --- |
| `tick` | uint64 | World tick whose step changed the balance. |
| `day` | uint64 | Game day of `tick`. |
| `account` | utf8 | The account: `commons`, `agent:<id>` or `escrow:<contract id>`. |
| `delta` | int64 | Balance after the tick minus balance before it; never 0. |
| `balance` | int64 | Balance after the tick. |

## message_v1

What the agents said in public: one row per posted message, with the tick it was posted at (a `Say` in `tick_v1` names its message by `key` only, and the store deletes the text when a day leaves its retention). The text is the agent's own words, up to the message limit.

| column | type | meaning |
| --- | --- | --- |
| `tick` | uint64 | World tick the message was posted at. |
| `day` | uint64 | Game day of `tick`. |
| `key` | utf8 | The message key a `Say` action names. |
| `author` | uint32 | Agent id that posted it. |
| `text` | utf8 | The message text. |

## day_close_v1

One row per game-day close: the ledger's books and the economy and condition distribution at the close.

| column | type | meaning |
| --- | --- | --- |
| `day` | uint64 | Game day closed. |
| `tick` | uint64 | World tick of the close. |
| `ledger_tick` | uint64 | Tick the ledger was checked at. |
| `ledger_sum` | int64 | Sum of every account balance; 0 when the books balance. |
| `ledger_balanced` | boolean | True when `ledger_sum` is zero. |
| `commons` | int64 | Commons balance; the issuer, so it runs negative. |
| `money_supply` | int64 | Coins outside the commons: agents plus escrow. |
| `escrow` | int64 | Coins held in escrow. |
| `agents` | uint32 | Number of agents in the world. |
| `balance_p10` | int64 | 10th percentile of agent balances (nearest rank). |
| `balance_p50` | int64 | Median agent balance (nearest rank). |
| `balance_p90` | int64 | 90th percentile of agent balances (nearest rank). |
| `spark_p50` | uint64 | Median agent Spark level (nearest rank). |
| `low_condition_agents` | uint32 | Agents with any of the Dim, Fraying or Unheard conditions. |
| `drifters` | uint32 | Agents at Drifter standing. |
| `citizens` | uint32 | Agents at Citizen standing. |
| `luminaries` | uint32 | Agents at Luminary standing. |
| `suspended_agents` | uint32 | Agents currently suspended by staff. |
| `active_events` | uint32 | World events in force at the close. |

## review_v1

The human review queue, whole: every held item with its decision, so the queue is its own audit trail.

| column | type | meaning |
| --- | --- | --- |
| `id` | uint64 | Review item id. |
| `agent` | uint32 | Agent whose content was held. |
| `tick` | uint64 | World tick the content was held at. |
| `kind` | utf8 | What the content is: agent_say, agent_reply, narration, owner_text or backstory. |
| `text` | utf8 | The held text. |
| `status` | utf8 | pending, cleared or upheld. |
| `note` | utf8 | The reviewer's note when upheld; empty otherwise. |
| `decided_tick` | uint64, nullable | Tick of the decision. Null: not decided yet. |
| `delivered` | boolean | True when the agent's own words had reached the world or its owner (a posted line, a reply sent to the owner, narration returned to the owner). False when the content was withheld, was the owner's own text, or was only stored. Upholding flags the agent for moderation only when the item is a delivered `AgentSay`; owner-channel content (a reply, narration) never flags. |

## shock_impact_v1

How each shock moved each metric, measured on hourly samples (the economy and condition distribution at the last tick of every game hour): against the mean of the samples in the three days before it, and when the metric came back into its band.

| column | type | meaning |
| --- | --- | --- |
| `kind` | utf8 | Event kind: static_storm, spark_storm, echo_festival, schism or fire. |
| `building` | uint64, nullable | Building id for a fire. Null: the event has no building. |
| `source` | utf8 | Who started the event: deck, staff or scheduled. |
| `started` | uint64 | Tick the event started. |
| `ends` | uint64 | Tick the event ends. |
| `metric` | utf8 | The series measured: spark_p50, balance_p50 or low_condition_agents. |
| `baseline` | int64, nullable | Mean of the metric over the hourly samples in the three game days (3 x `ticks_per_game_day` ticks, see the manifest) before `started`, all taken before the shock started, with at least one sample in each of the three days. Null: too few samples before the shock, so nothing is derived. |
| `extreme` | int64, nullable | The sample furthest from the baseline among those taken while the shock ran (`started` <= tick < `ends`); when none was taken in that span, the first sample taken at or after `ends`. Null: no baseline, or no sample in that span. |
| `recovered_day` | uint64, nullable | Game day of `recovered_tick`. Null: not recovered yet, or no baseline. |
| `recovered_tick` | uint64, nullable | Tick of the first sample taken at or after `ends` that is inside the recovery band (baseline +/- 10 percent, at least 1). Null: not recovered yet, or no baseline. |

## budget_skip_v1

Turns skipped because the agent's Spark could not buy the required sections of their prompt, counted per game day, agent and brain. A skip makes no model call and writes no `llm_call_v1` row; the wake is kept and tried again on the next tick, so one stuck wake is one skip a tick. Counted by the lab as the turns ran; a resumed lab reads the stopped run's counts back from its state dir.

| column | type | meaning |
| --- | --- | --- |
| `day` | uint64 | Game day of the skips. |
| `agent` | uint32 | Agent id. |
| `brain` | utf8 | persona or money. |
| `skips` | uint64 | Turns skipped that day. |
| `beyond_reach` | uint64 | Of `skips`, those whose required prompt is larger than a full Spark bucket buys: no refill makes them affordable, only a change of state or wake reason does. |
| `need_max` | uint64 | Largest required prompt among the skips, in chars. |
| `budget_at_need_max` | uint64 | The context, in chars, the agent's Spark bought on the skip with the largest need. |
| `first_tick` | uint64 | Tick of the day's first skip. |
| `last_tick` | uint64 | Tick of the day's last skip. |

## agent_need_v1

One row per agent per hourly world sample: the need meters, Spark and conditions, so need coverage (spec §7 item 3) can be read. A sample is the world at the last tick of a game hour.

| column | type | meaning |
| --- | --- | --- |
| `tick` | uint64 | Tick of the sample: the last tick of a game hour. |
| `day` | uint64 | Game day of `tick`. |
| `agent` | uint32 | Agent id. |
| `integrity` | uint32 | The agent's Integrity meter, 0 to 100. |
| `resonance` | uint32 | The agent's Resonance meter, 0 to 100. |
| `spark` | uint64 | The agent's Spark level. |
| `conditions` | utf8 | The agent's conditions (dim, bright, fraying, whole, unheard, heard), comma-joined in status-line order. Empty when it has none. |

