# Study: cache health, paired with command batching

Date: 2026-11-24. Status: under study. This is an idea being studied, not a decision.

## Question

The owner asked to pair command batching (see `docs/studies/2026-11-24-command-batching/study.md`) with "good cache health", so that Claude reuses its prompt cache within a session and spends fewer tokens. This study covers how Claude Code's prompt cache works, what the local transcripts show, and which rules or settings would save the most.

The batching study's findings and owner decisions are not re-argued here. Batching rules go into agent prompts, planner first. Scripts fail loudly on hook refusals. `/fewer-permission-prompts` is approved. There is no prompt queue between tasks. Auto mode is already in use.

## How the cache works (sources checked 2026-11-24)

**Prices.** A 5-minute cache write costs 1.25x the base input price. A 1-hour write costs 2x. A cache read costs 0.1x on most models, but 0.05x on Opus 5.5 and Sonnet 5.5 and 0.025x on Fable 5.1 and 5.2 ([API docs, prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching); [pricing](https://platform.claude.com/docs/en/about-claude/pricing)). List prices per MTok:

| Model | Input | 5m write | 1h write | Read | Output |
|---|---|---|---|---|---|
| Opus 5.5 | $4 | $5 | $8 | $0.20 | $20 |
| Sonnet 5.5 | $2 | $2.50 | $4 | $0.10 | $10 |
| Fable 5.2 | $8 | $10 | $16 | $0.20 | $40 |

So on Opus 5.5, re-writing a token to the 5m cache costs 25 times as much as reading it.

**Lifetime.**
- The default TTL is 5 minutes. Each hit refreshes the entry at no extra cost. The clock runs "from the start of the request that writes or reads the cache entry" ([API docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)).
- Claude Code splits requests into two TTL buckets ([Claude Code docs, prompt caching](https://code.claude.com/docs/en/prompt-caching)):
  - **Main conversation:** 1 hour on a subscription within plan usage. It drops to 5 minutes on usage credits, an API key or a cloud provider.
  - **Everything else** (subagents, workflows, forks, compaction, titles): 5 minutes, even on a subscription.
- The TTL controls are:
  - `promptCacheTtl` / `CLAUDE_CODE_PROMPT_CACHE_TTL` for the main conversation.
  - `subagentPromptCacheTtl` / `CLAUDE_CODE_SUBAGENT_PROMPT_CACHE_TTL` for everything else.
  - A per-agent `cacheTtl` in the subagent's `experimental` frontmatter.
  - `ENABLE_PROMPT_CACHING_1H=1`, which sets both buckets to 1 hour.
  - `FORCE_PROMPT_CACHING_5M=1`, which overrides all of the above.
  - These need v2.1.242 or later, and frontmatter needs v2.1.248 or later. The installed version is 2.1.331 (same source).
- **Verified locally:** neither `~/.claude/settings.json` nor the project `.claude/settings.json` sets an `env` block or any TTL key. Every main-session cache write in the transcripts is 1h and every subagent write is 5m, which matches the subscription default.

**What breaks the prefix** ([Claude Code docs](https://code.claude.com/docs/en/prompt-caching); [API docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)):
- **Order of the request:** tools, then system, then messages. A change at any level invalidates that level and everything after it. The match is exact, with no per-segment caching.
- **Causes listed in the docs:**
  - a model switch, including an `opusplan` toggle, a skill whose frontmatter names a different model, and automatic model fallback;
  - a change of effort level, except on Opus 5.5, Sonnet 5.5, Haiku 5.5 and Fable 5.1+ with an API key or subscription, where the cache is kept;
  - turning fast mode on or off;
  - adding or removing MCP servers or plugins, only when tools load upfront (with tool search, the tool list is frozen at the first request);
  - denying a whole tool;
  - compaction;
  - many images;
  - upgrading Claude Code.
- **What does not break it:** CLAUDE.md is read at session start, `/clear` and `/compact`, so editing it mid-session should not invalidate the running cache. This is inferred from the docs' layer table, not stated outright. Skills and plan mode are appended as messages, and toggling the advisor tool keeps the prefix ([Claude Code docs](https://code.claude.com/docs/en/prompt-caching)).

**Minimum size.** The minimum cacheable prefix is 512 tokens for Opus 5.5, Sonnet 5.5, Haiku 5.5 and Fable 5.x ([API docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)). It does not matter here: no subagent's first request is that small (smallest-tenth first-turn write 6.9k, below).

**Subagents.**
- A subagent has its own system prompt and tools, so its first request does not read the parent's cache. It then warms its own cache ([Claude Code docs](https://code.claude.com/docs/en/prompt-caching)).
- A fork inherits the parent's prefix and reads its cache.
- A resumed subagent "can read the cache the original run warmed", but only if the cache is still within its TTL.
- In a workflow fan-out of agents with the same prefix, Claude Code holds all but the first agent for up to 5 seconds so that they read the first agent's prefix (same source).

**Idle.**
- The first message after a break longer than the TTL re-processes the full context ([costs](https://code.claude.com/docs/en/costs)).
- Idle compaction applies at 200k tokens and above by default ([env vars](https://code.claude.com/docs/en/env-vars), `CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS`).
- `/usage` shows a `Prompt cache (main)` line: hit share, misses with a likely cause, and warm or cold. It covers the main conversation only, not subagents ([costs](https://code.claude.com/docs/en/costs)).

**Background reading, not fetched:** Anthropic, ["Lessons from building Claude Code: Prompt caching is everything"](https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything). It is linked from the Claude Code docs; not verified here.

## Local measurements

**Data.** Every transcript under `~/.claude/projects/-home-lestairon-projects-agent-world/`: 18 main sessions and 476 subagent transcripts, 2026-10-31 to 2026-11-24. A model turn is one distinct `message.id`. REPL inner calls (`isVirtual`, model `<synthetic>`) are excluded.

Costs are list-price dollars from the table above. The owner is on the subscription default, so these are **list-price equivalents of plan usage, not a bill**.

**Re-write definition.** A turn's lost cache is the previous turn's context minus this turn's cache read, counted when it exceeds 2k tokens. That is the cached prefix written again.

### Where the money goes

| Bucket | Total | Cache reads | Cache writes | Output | Lost to re-writes | Lost as share of writes |
|---|---|---|---|---|---|---|
| main sessions | $341.54 | $130.47 | $151.51 | $59.54 | $89.06 | 59% |
| general-purpose (studies, workflows) | $509.85 | $178.98 | $178.82 | $151.99 | $39.21 | 22% |
| implementer | $143.79 | $50.69 | $50.39 | $42.69 | $16.36 | 32% |
| planner | $91.20 | $21.96 | $38.99 | $30.24 | $17.27 | 44% |
| reviewer | $90.71 | $20.12 | $45.12 | $25.46 | $8.82 | 20% |
| saboteur | $8.81 | $3.41 | $2.74 | $2.66 | $0.07 | 3% |
| **all** | **$1,186.63** | **$405.81** | **$467.94** | **$312.76** | **$170.79 (14% of total)** | 36% |

- By tokens, the hit ratio is high. About 2,531M tokens were cache reads against 93.5M cache writes, so about 96% of prompt tokens came from cache (`models.mjs`).
- By money, cache writes are the largest line, at 39% of spend. That is because reads are so cheap on these models.
- Uncached input is negligible: under $0.15 in total.

### Why the cache was re-written

| Cause | Events | Re-written tokens | Cost |
|---|---|---|---|
| main: idle gap > 1h (1h TTL expired) | 49 | 9.13M | $72.62 |
| subagent: idle gap > 1h | 41 | 7.27M | $36.55 |
| subagent: idle gap 5m–1h (5m TTL expired) | 61 | 9.83M | $34.87 |
| main: compaction | 24 | 1.35M | $10.47 |
| subagent: prefix changed, no gap | 292 | 1.10M | $5.82 |
| main/subagent: model switch | 5 | 0.65M | $4.62 |
| subagent: compaction | 8 | 0.50M | $2.50 |
| main: prefix changed, no gap | 66 | 0.25M | $1.49 |
| main: gap 5m–1h | 1 | 0.12M | $1.85 |

**Reading.**
- **Gaps cause most re-writes.** TTL expiry accounts for about $146 of the $171 re-written. Prefix churn without a gap costs about $7 in 24 days, so the stable prefix (tool lists, CLAUDE.md, MCP) is already healthy.

**What precedes the 77 subagent gaps of 5m–1h:**

| Preceded by | Gaps | What they are |
|---|---|---|
| `SubagentHandback` (resumed later) | 32 | subagent resumed with SendMessage after its handback |
| end of turn | 15 | same pattern as the handback resumes |
| an awaited `Bash` command | 13 | 306–2,185 s |
| an awaited `REPL` script | 10 | six of them 607–618 s, which is the 600 s script/command limit |
| `Poll` | 5 | 304–456 s |
| other | 2 | |

**Poll already keeps the cache warm.** Of the subagent Poll waits over 200 s, the large majority end at 270–275 s. That fits the Poll tool's own description: the wait "ends shortly before the prompt cache would expire". A long wait done through Poll costs a cheap read every ~4.5 minutes instead of a re-write.

### Fresh spawns and large outputs

**Spawn cost.** A fresh subagent's first turn writes a median of 19.3k tokens (10th–90th percentile 6.9k–33.6k) and reads a median of 7.5k from a shared prefix. First-turn writes are 5–14% of subagent writes, depending on type (`decompose.mjs`; only its first-turn figures are used here).

**Large additions.**
- Turns that add more than 10k new tokens at once hold 29% of all newly written tokens. There are 1,026 such turns.
- In subagents they mostly follow `Bash`, `Read`, `REPL` and `Poll` results, that is, large command or script output.
- Each such token is written once and then read on every later turn. Upper bound on that carry cost in subagents: **about $142** (general-purpose $76.63, reviewer $25.53, implementer $21.16, planner $17.20, saboteur $1.20).
- It is an upper bound because it ignores compaction and later re-writes. The main-session figure was dropped, because those effects dominate there.

### What-if: a 1h TTL for subagents

Setting `subagentPromptCacheTtl: 1h` would turn the 5m–1h subagent misses into reads. That **saves $33.52 but costs $140.76** more, because every subagent write would be priced at 2x instead of 1.25x. It is a net loss for every agent type:

| Agent type | Net |
|---|---|
| general-purpose | −$66.00 |
| reviewer | −$19.76 |
| planner | −$10.21 |
| implementer | −$9.46 |
| all types | about −$107 |

**This is a measured "no"**, including the per-agent `cacheTtl` frontmatter for any single type.

## Ranked options

Savings are scaled to the 24-day window ($1,187 list-equivalent). Estimates are marked.

The order is by saving per unit of effort, with ties going to options that fit the batching prompt change. Option 4 has the largest measured bucket ($72.62), but it depends on owner habit, so it ranks below the two prompt rules. Option 1's figure is half of an upper bound.

1. **Keep big outputs out of context** (agent prompt; same change as the batching rules).
   - **The rule:** a script writes long command output (cargo test, logs, diffs, search hits) to a file under the scratchpad or ledger. It returns `preview(out)` or a parsed summary, then reads slices on demand.
   - **Fit with batching:** this is the natural partner of batching. A batched script that returns everything it gathered is the main source of the >10k additions.
   - **Saving:** halving those additions saves up to about $70 (estimate: half the $142 upper bound). Effort is low.
2. **Never let a subagent sit more than about 4.5 minutes between model turns** (agent prompt; same change as the batching rules).
   - **The rule:** give long builds and tests an explicit `.timeout(240000)`, so they move to the background and the script returns. Or start them unawaited. Then wait with `Poll`, which ends its wait at about 271 s, before the 5m TTL.
   - **Where the misses came from** (`syncgaps.mjs`):
     - All 13 Bash-preceded misses are from 2026-11-01 to 2026-11-14, before Code Mode. They were direct `Bash` calls.
     - 9 of the 10 REPL-preceded misses were dispatched (async) scripts, from 2026-11-20 to 2026-11-24. Four of them have gaps of 607–618 s, which matches the 600 s default command timeout.
     - So the batching advice "await the build inside the script" can still hold a subagent past the TTL when the command keeps the default 10-minute timeout. Why the automatic wait after dispatch did not end at about 271 s there is unconfirmed.
   - **Saving:** only post-Code-Mode misses count, so about $6 in the window (estimate: 10 of the 61 misses' share of $34.87). It also removes the slower cold turn. The value is mainly as a guard in the batching text. Effort is low.
3. **Do not resume a subagent whose cache is cold; spawn fresh with a short brief** (orchestrator: `/step` and the workflow scripts, not agent prompts).
   - **Why:** after a handback, a resume more than 5 minutes later re-writes the whole subagent context. The mean context at the end of a run is 77k for reviewers and 109k for implementers. A fresh spawn writes about 19k plus whatever it re-reads.
   - **The rule:** resume within 5 minutes (for example, reviewer findings sent straight back to the implementer), or else spawn fresh with the findings and the plan path.
   - **Saving:** about 47 of 77 mid-gap misses plus most of the 41 over-1h subagent misses: up to about $50 of the $71 (estimate). The real saving is lower, because a fresh agent re-reads files. Effort is medium.
4. **Owner habit: `/clear` (free) or `/compact` before leaving a main session idle for more than 1 hour, or start a new session on return** (no code).
   - **Why:** main sessions lost $72.62 to 49 returns after more than 1 hour, about $1.48 each at a mean end context of 145k. This is the largest single bucket.
   - **Check it:** the `/usage` `Prompt cache (main)` line shows warm or cold before you return.
   - **A setting instead of a habit:** `idleCompaction` and `CLAUDE_CODE_IDLE_COMPACT_MIN_TOKENS` (minimum 100,000; default 200,000) might do this automatically ([env vars](https://code.claude.com/docs/en/env-vars)). When idle compaction fires relative to the 1h TTL is unconfirmed: the settings-reference page came back truncated before that entry. If it fires only after expiry, it saves nothing.
   - **Saving:** up to about $60 (estimate, if most returns start small). Effort: a habit.
5. **Keep the stable prefix stable: settings, not new rules.**
   - **Keep:** model and effort fixed within a session, and no mid-session MCP or plugin toggles.
   - **Why it is last:** it is already healthy, at about $7 lost to prefix churn plus $4.62 to model switches.
   - **The one exception:** an `opusplan` setting or a skill with a different `model:` in a main session would add misses.

**Rejected:** a 1h subagent TTL (`subagentPromptCacheTtl`, `ENABLE_PROMPT_CACHING_1H`). It is a net loss of about $107 (above).

**Neutral:** batching itself barely changes write cost, because the same content is appended either way. It cuts reads in proportion to the turns it removes. If half the single-action scripts merged (about 12% fewer subagent turns, estimate from the batching study's 22–27%), that saves about 12% of $275 in subagent reads, about $33.

**Same prompt change as the batching rules:** options 1 and 2. Option 3 is an orchestrator change, option 4 is an owner habit, and option 5 is already met.

## Open points

- The re-write cause for "end of turn" gaps is inferred from the preceding tool. Which of those were SendMessage resumes and which were workflow waits is not separated.
- The large-output carry is an upper bound. A real number needs a before/after run of the preview rule.
- The cost table uses list prices. Plan-usage weighting may differ (unconfirmed).

## Sources

1. Anthropic API docs, Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching (fetched 2026-11-24)
2. Anthropic API docs, Pricing: https://platform.claude.com/docs/en/about-claude/pricing (fetched)
3. Claude Code docs, How Claude Code uses prompt caching: https://code.claude.com/docs/en/prompt-caching (fetched)
4. Claude Code docs, Manage costs effectively: https://code.claude.com/docs/en/costs (fetched)
5. Claude Code docs, Environment variables: https://code.claude.com/docs/en/env-vars (fetched; the page was truncated after `CLAUDE_CODE_MCP_TOOL_IDLE_TIMEOUT`)
6. Anthropic blog, Lessons from building Claude Code: Prompt caching is everything: https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything (linked from source 3, not fetched)
7. Command batching study: `docs/studies/2026-11-24-command-batching/study.md`

## Appendix: method and scripts

The scripts are in `docs/studies/2026-11-24-cache-health/scripts/`. They print numbers only and no transcript content. They were run 2026-11-24 at about 14:38Z with `node <script>`.

- `cost.mjs`: dollar split per bucket, re-write causes, and the 1h subagent TTL what-if. Prices are hard-coded from source 2.
- `gaps.mjs`: the per-type 1h-TTL what-if and the tools preceding 5m–1h subagent gaps.
- `pollgaps.mjs`: gap durations by preceding tool, and Poll wait lengths.
- `carry.mjs`: the carry cost of turns adding more than 10k tokens (upper bound).
- `models.mjs`: token totals per model, and the TTL split of writes.
- `syncgaps.mjs`: date, and dispatched-or-synchronous, of the Bash- and REPL-preceded 5m–1h subagent gaps.
- `decompose.mjs`: first-turn (spawn) write and read sizes. Its re-write split counts large appended outputs as re-writes and is superseded by `cost.mjs`.

Re-write rule: lost = previous turn's (input + cache read + cache write) minus this turn's cache read, counted when above 2,000 tokens. The cause is assigned in this order:
1. a compact boundary between the two turns;
2. a model change;
3. the gap: over 1 hour, 5 minutes to 1 hour, or under 5 minutes (prefix changed).
