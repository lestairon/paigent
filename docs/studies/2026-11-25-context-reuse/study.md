# Context reuse across agents: stop re-reading what an earlier agent had

**Superseded in part (2026-11-25):** proposal 1's saving (about 2.5M) and the 58k / 2.9M figures for kept agent results are wrong. See [returns-and-orchestrator.md](returns-and-orchestrator.md).

Date: 2026-11-25. Status: under study. Nothing here is decided.

## The answer

1. Re-reading files is not agent-world:S25's main cost. Of 19.9M subagent cache reads, avoidable re-reading is about 1.5M to 2.5M (est.). The bigger costs are turns times context: the per-turn prefix is 4.7M, reviewer turns tripled after agent-world:S24's text, and one finding that was found but not acted on led to 2.2M of rework (gross).
2. The orchestrator kept 15 full agent results, which cost about 2.9M later reads (est.). Agents should return one status line and a path.
3. Forward transfer works when it is a file a script hands to every later agent: the step's reviewed found:/open: lines plus a facts sheet with re-check commands. agent-world:S24's summary block already gives this to the next implementer only. Reviewers, the branch review and fix waves do not get it.
4. "Prepare ahead" without parallel work: implementer N, with its context still warm, writes a short note for N+1. A new preparer spawn (agent-world:S28) moves the reading earlier but does not remove it, and probably adds tokens.
5. agent-world:S26 and agent-world:S27 do nothing for re-reading, and agent-world:S28 likely adds cost. Claude Code hooks (SubagentStart context injection, PostToolUse logging) and subagent `skills`/`memory` frontmatter can carry the hand-off reliably. They are verified in the docs.
6. RAG or Hindsight: not recommended. Our facts are exact, small, versioned in git and change inside a step. Retrieval adds staleness, misses, new infrastructure, and sends text to an extraction model.

## A. Where agent-world:S25 re-read and re-discovered (measured)

Sources: the 23 agent-world:S25 spawns in sessions e86b3b11 and 40e67f0c, the 18 agent-world:S24 spawns,
and the resumed orchestrator session windowed to agent-world:S25's close (17:49 UTC).
Scripts: `ctx-study/reads.mjs`, `agg.mjs`, `orch.mjs`, `compose.mjs`,
`remain.mjs`, `turnkinds.mjs` in this session's scratchpad (not committed).

Method. A model turn is an assistant message with usage (REPL inner calls are
logged as virtual messages with no usage and are not turns). A read is a Read
call, an inner Read, or cat/sed/head/tail/file() on a path. A turn's reads are
charged the next turn's cache writes, split evenly over the files named, and
those writes times the turns left give the cache reads they cause. So per-file
figures are upper bounds. A file read inside a script whose content is not
returned costs nearly nothing: many ledger reads show 0k for that reason.

### A1. Spend by role

| Role | agent-world:S25 n | turns | cache reads | cache writes | output | prefix x turns | agent-world:S24 n | agent-world:S24 turns | agent-world:S24 cache reads |
|---|---|---|---|---|---|---|---|---|---|
| planner (opus) | 1 | 41 | 6.00M | 0.23M | 0.09M | 0.67M | 1 | 26 | 2.33M |
| implementers | 8 | 87 | 5.25M | 0.55M | 0.12M | 1.44M | 8 | 64 | 1.58M |
| task reviewers | 8 | 66 | 4.21M | 0.51M | 0.10M | 1.38M | 8 | 24 | 0.40M |
| fix implementers | 3 | 36 | 2.43M | 0.21M | 0.04M | 0.60M | 0 | — | — |
| re-reviews | 2 | 17 | 1.03M | 0.13M | 0.03M | 0.31M | 0 | — | — |
| branch review (opus) | 1 | 17 | 1.03M | 0.09M | 0.02M | 0.33M | 1 | 7 | 0.24M |
| **subagents** | 23 | 264 | **19.94M** | 1.72M | 0.40M | 4.73M | 18 | 121 | **4.54M** |

- Orchestrator, resumed session, windowed to close: 69 turns, 12.9M cache reads,
  started at 36k, ended at 278k (brief: 13.2M, 284k). The paused session adds at least 1.6M.
  **This corrects the repeated-work study's option A.** It estimated 1M to 3M for a
  step run from a fresh session. This session was fresh and still reached 12.9M.
  A fresh session alone does not hold; proposals 1 and 3 are what keep it small.
- What entered its context, measured: agent results about 57k tokens, other
  poll results 14k, its own scripts 20k, skill text 11k, advisor 7k. That is
  about 110k of the 242k growth. The rest (thinking, system reminders) is not explained here.
- **The 15 agent results the orchestrator kept** were about 58k tokens. Every
  later turn re-read them: about **2.9M cache reads** (est.: chars/3.6 times
  turns left). Its own REPL scripts (briefs and spawn prompts it wrote) added
  about 20k tokens; skill text 11k; advisor results 7k.
- **Reviewers grew most: 0.40M to 4.21M, 3 to 8.3 turns each.** Per-turn
  traces of the T5, T7 and T8 reviews show three causes: (1) the task: T7's
  review re-ran the back-fill dry run five times, T8's read 22 other ledgers in
  one turn to check agent-world:S13; (2) agent-world:S24's agent text (5add4df..b80487c, merged 02:01 to
  02:08, so agent-world:S25 was the first step under it): reviewers now read sibling
  summaries and reports and write the review over 2 to 4 turns; (3) fix rounds.
  The data does not split (1) from (2) cleanly.
- **Fix rounds cost 3.46M** (3 fix spawns, 2 re-reviews): 17% of subagent reads.

### A2. What is reading and what is not

Of 19.94M subagent cache reads:
- **Prompt prefix re-read every turn: 4.73M (24%).** System prompt, tools,
  agent file: 15k to 23k per turn. Only fewer turns lower it.
- **Context brought in by reads: 1.13M of the 1.72M cache writes (66%)**,
  causing up to 10.1M later cache reads (51%, upper bound).
- **The rest** (est.): about 0.25M of first-turn writes, and about 0.35M of
  writes from command output, test runs and the agent's own edits and output
  (0.40M output tokens).

Reads by kind, agent-world:S25 subagents (agent-file reads; writes; caused cache reads):

| Kind | files | reads | writes | caused | Necessary? |
|---|---|---|---|---|---|
| tool code (`.claude/tools/**`) | 16 | 68 | 0.25M | 2.11M | mostly: the code under change. Whole-file reads; the graph does not index `.claude/` |
| sibling outputs (reports, reviews, progress.md) | 29 | 89 | 0.26M | 2.01M | partly: see A3 |
| plan, SKILL.md, agent files, items | 12 | 48 | 0.17M | 1.86M | partly: the plan was opened by 20 of 23 agents (68k writes, 657k caused) |
| other ledgers and items (the task's data) | 74 | 161 | 0.11M | 1.38M | yes: agent-world:S25's subject was ledgers |
| review packages (diffs in the scratchpad) | 72 | 78 | 0.19M | 1.32M | yes: independent verification |
| tests | 11 | 24 | 0.07M | 0.81M | yes |
| own brief | 8 | 23 | 0.07M | 0.62M | yes |

agent-world:S24 for contrast: 0.52M writes in all; plan and process text 0.06M, tool code 0.04M.

### A3. Repeats across agents

- **Reviewer N re-reads implementer N's files**: 32% to 55% of a agent-world:S25
  reviewer's read writes (T8 48k of 88k; T5 39k of 75k). This is the
  independent check. Necessary.
- **Implementer N+1 shares with implementer N**: 5k to 24k writes per task (agent-world:S24: 0 to 9k).
- **Catch-up for missing summaries**: T1 to T3 reviews had no summary block,
  so T5 to T8 implementers each read task-1/2/3-review.md: about 8k writes and
  71k caused per file, about 0.2M for the three. A measured cost of a missing
  summary, one-off.
- **The same facts re-derived by about seven agents in turn.** The back-fill
  counts (93 records, 37 unplaced, 48 not selected; then 41/48; then 42/49;
  "72 of 93 touch unknown") were computed by the planner (Context table) and
  re-found by T7, T7 review, T8, T8 review, the branch review and the fix wave,
  mostly by reading backfill-report.md (5 readers, 34k writes, 257k caused) and
  task-7-report.md (6 readers, 158k caused) and re-running the dry run. The
  re-run is the check; the reading around it is not.
- **A finding re-found instead of acted on.** T8's review wrote "agent-world:S13 ledger
  lines 96-102 (7 numbered deferred minors) are neither recorded nor listed"
  and approved. The opus branch review (1.03M) found it again, and a fix wave
  (1.66M) plus re-review (0.51M) followed. The branch review was not handed the
  task reviews' found: lines as input.
- **progress.md read by 9 agents** (42k writes, 359k caused); task-5-review.md by 9.

### A4. Avoidable, estimated

Avoidable reading (plan re-opens beyond the brief, sibling reports read in full
where a reviewed summary or facts line would do, re-deriving known counts):
about **1.5M to 2.5M of 19.9M** subagent cache reads (8% to 13%). The orchestrator's
kept agent results: about 2.9M of 13.2M. **Re-reading files is not the main
cost.** Turn count times context size is: the prefix alone is 24%, reviewer turns
tripled, and one missed hand-off caused 2.2M of rework (gross; about 1.4M to 1.7M net).

## Proposals, ranked

Savings are per step at agent-world:S25's size. "Measured" means taken from section A; everything else is an estimate.

| # | What | Saving, net of added context | Quality risk; effect on agent-world:S25's two catches | Build | Where | How the build measures it |
|---|---|---|---|---|---|---|
| 1 | **Agents return a short result.** The final message is status, the report path and the summary's 5 lines, at most about 600 tokens. The full report goes in the file. | about 2.5M orchestrator reads (of 2.9M measured kept; est.) | none. Catches unaffected: reviews and files are unchanged | S: agent text plus SKILL.md 4, about 20 lines | new small step, or agent-world:S27 | orchestrator tokens from kept agent results (new step-measures field) |
| 2 | **Act on found:.** A task review's found: line that names a gap in the task's own deliverable is a finding. The branch review gets the task reviews' found:/open: lines to confirm closed or carried. | when such a miss occurs: 2.2M gross (branch fix wave 1.66M plus re-review 0.51M, measured); about 1.4M to 1.7M net, since acting at T8 still costs a fix round like T5's | lowers risk. It would have moved the agent-world:S13 catch from the branch review to T8 | S: reviewer.md, SKILL.md 4.2 and 5 | agent-world:S29 (§6 rules) or a spec revision | branch findings already present in a task review's found:, per step |
| 3 | **Orchestrator hygiene.** Never print plan sections, templates, specs or long diffs; send side questions to another session. | 1M to 3M (est.) | none | S: SKILL.md 0 | small step | orchestrator context at close |
| 4 | **Advisor at small context only**: before the planner's spawn and at close-out, or from a subagent given paths. | most of about 0.9M uncached input (brief's figure) | low | S | owner's call | advisor calls and the context at each |
| 5 | **Index `.claude/tools` in the code graph**, so agents read a function, not a whole file. | 0.6M to 1.0M of 2.11M tool-code reads (est.) | low. Catches unaffected | S if an indexer setting; M if an exporter | agent-world:S27 | tool-code read writes per step |
| 6 | **Review package with deterministic outputs.** A script runs the plan's named task commands (for example T7's dry run, which its review ran 5 times) and puts the outputs beside the diff. The reviewer still runs the full check, reads the ledgers itself, and re-runs what it doubts. | 0.3M to 0.6M (est.) | low to medium. Both catches came from reviewers reading ledgers (T5: duplicate records; T8: agent-world:S13 lines). That reading stays | M: script plus SKILL.md 4.2 | spec revision near §6.5 | reviewer turns and commands re-run, against agent-world:S24's 3 turns and agent-world:S25's 8.3 |
| 7 | **Step hand-off file** `handoff.md`, built by script: the reviewed found:/open: lines of finished tasks, plus facts with re-check commands. Every later spawn reads it first. | gross 0.4M to 1.0M, minus about 0.4M to 0.8M for carrying a 2k-4k file through about 200 later turns: **0 to 0.5M net**. Its value is quality more than tokens | low to medium: anchoring; facts carry their command. Gives reviewers the agent-world:S13 line early | M: 40-line script, SKILL.md 4, agent text | spec §5.5 revision | sibling-output reads per spawn |
| 8 | **Brief carries only the plan's Context lines this task names** (the planner marks them; the script cuts them). Pasting the whole Context and Global Constraints (about 7.7k tokens) into every brief would add about 2.0M (7.7k times 264 turns) to save at most 0.66M. It loses. | 0.3M to 0.5M (est.) | low | S | small step | plan reads per spawn |
| 9 | **Note for the next task from a warm implementer.** When N+1 depends on N, implementer N ends its report with "for N+1": the functions N+1 calls, as they now stand, with line refs. The reviewer checks it with the summary; a fix round marks it stale (§8.3's rule). The note is small, so its carry cost is negligible. | 0.1M to 0.4M (est., from the measured N to N+1 overlap of 5k to 24k writes) | low | S | alternative to agent-world:S28's preparer | prep used/stale/discarded (5.6), N+1 reads |

Not proposed, by evidence:
- **A read ledger as a saver.** An agent needs the content in its own context, so a log of who read what cannot skip a read. It only helps measurement: a PostToolUse hook that logs path, size and agent_type could feed step-measures, replacing my regex attribution.
- **Fork for task agents.** A fork inherits the parent conversation, and the orchestrator's is 150k to 500k.
- **Warm resume for fix rounds.** It is close to neutral in agent-world:S25. The T5 implementer ended at 85k context, and the fix was spawned 5 minutes later, past the cache TTL. Resuming would re-write about 85k and re-read it each turn. The fresh fixes cost 0.45M and 0.32M. Resume pays only when the fix starts inside about 5 minutes and the context is under about 60k. This stays the owner's question.
- **1-hour cache and one warm implementer**: still rejected (spec §12, repeated-work study).

## B. Forward transfer: design

- **Who writes it.** Implementers already write found: (5.5). Add a facts form: `- <fact> | check: <command> | as of <commit>`, for numbers and positions that later agents need, such as back-fill counts and ledger line numbers. The planner seeds the sheet from its Context table.
- **Who checks it.** The task reviewer, together with the summary (agent-world:S24's rule). An unchecked fact never reaches a sibling.
- **When it goes stale.** At the commit of any later change to a path the fact's command reads. The script marks those lines stale, and the next reader re-runs the command.
- **How it reaches the agent (proposal 7).** A script assembles `handoff.md`, and the brief names it first. Option: a project SubagentStart hook, matched on implementer and reviewer, injects it as additionalContext. Then no prompt can forget it.
- **Prepare ahead, not parallel.** Proposal 9. The agent that holds the context writes the note at no read cost. No new spawn, and nothing is written ahead.
- **Effect on the deep checks.** They stay. Re-running a command is the check. What goes away is reading reports in order to find the number.

## C. What agent-world:S26 to agent-world:S28, §5.5 and the plan's Context already give

| Mechanism | Covered by | Gap |
|---|---|---|
| Hand-off of findings | §5.5: partly | It reaches only the next implementer. Reviewers, the branch review and fixes do not get it. No facts with commands. T1 to T3 had none (pre-agent-world:S24 text). |
| Planner facts for all agents | plan ### Context: partly | Static after planning. About 27.7k chars, so agents open the plan anyway. |
| Prepare ahead | agent-world:S28 §8.2: partly | A new sonnet spawn, with prefix and turns, re-reads what N+1 will read. It saves wall clock, not tokens. On "/step lacks SendMessage": the tool exists in this environment (checked with describeTool) and resumes an agent with its full history (docs). /step's `allowed-tools` does not list it. If that grant is what §8.2 meant, adding it is one line. |
| Lanes | agent-world:S26 | Nothing for reading. Catch-up adds a review per lane. |
| Hooks | agent-world:S27 §9 | Only the auto-mode text, the search gate and the cargo hook. agent-world:S27 is where proposals 1, 5 and the logging hook could land, by spec revision. |
| Orchestrator hygiene, advisor | none | — |

## D. Re-reading less: notes on each option

- **Context packs in briefs (8) and planner excerpts:** the plan already pastes excerpts. The gain is in not opening the plan.
- **Shared prompt prefix:** it is already shared. The about 9.3k shared prefix is measured. The rest of the 15k to 23k is per agent type. Only fewer turns lower its 24% share.
- **Granularity and number of reviews:** agent-world:S25's 8 tasks cost 19.9M. 5 of 8 passed clean the first time. Merging pure-text tasks (T5, T6 both edit agent text) would save one spawn pair, about 1M. That trades against the per-task drift gate. Measure before deciding (repeated-work option E).
- **Orchestrator and advisor:** proposals 1, 3 and 4 together are the largest single lever, larger than any subagent change.

## E. Claude features (checked 2026-11-25)

| Feature | Status | Can do here | Cannot |
|---|---|---|---|
| SubagentStart hook, `additionalContext` | verified: code.claude.com/docs/en/hooks ("SessionStart and SubagentStart: at the start of the conversation") | Inject handoff.md into each implementer or reviewer, matched by agent type | Its exact input fields are unverified (the page was cut off) |
| PreToolUse / PostToolUse `additionalContext` | verified, same page ("next to the tool result"); hooks fire in subagents with `agent_id`, `agent_type` | Log reads for measurement; add "fact X is in handoff.md" on a Read of a known file | Cannot skip a read without denying it. `updatedInput` is implied, not confirmed |
| SubagentStop, `last_assistant_message` | verified (named on the hooks page) | A script could save the result to a file and keep the orchestrator's copy short | Whether it can shorten what the parent receives: unverified |
| Subagent `skills:` frontmatter | verified: docs/en/sub-agents ("full content … injected … at startup") | Preload a fixed role text, part of the cached prefix | Adds the text to every turn's prefix: only for small, always-needed text |
| Subagent `memory:` (user, project or local dir, first 200 lines or 25KB of MEMORY.md) | verified, same page | A per-role lessons file across steps | Not per-step state. It grows the prefix, needs curation, and goes stale |
| `maxTurns` frontmatter | verified, same page | A ceiling on reviewer turns | A blunt cap: returns partial work |
| Resume via SendMessage | verified: docs plus describeTool ("a send resumes it from its transcript") | Fix rounds by the same agent | Pays only inside the cache TTL (see above) |
| Fork | verified: inherits the parent conversation and tools, on by default | Side questions that need the orchestrator's context | Cache sharing with the parent unverified. Wrong for task agents |
| Prompt caching | verified: platform docs: 5 min default, 1 h at 2x write; reads 0.05x on Opus/Sonnet 5.5; 100% identical prefix; entry usable only after the first response starts | Explains why parallel spawns miss | No cross-model sharing stated |
| Context editing (clear tool results), memory tool, compaction | verified for the API (beta header context-management-2025-06-27). Claude Code availability unverified | Only in an Agent SDK or API driver of our own | Clearing invalidates the cache from that point |
| MCP step store | general MCP, not checked further | A step-facts server | Same content as a file, plus a server to run. A file is enough |
| Workflow tool | unverified: not available to me | — | — |

## F. RAG and Hindsight

Hindsight (vendor page): retain/recall/reflect. It extracts typed facts using an LLM, recalls by semantic, BM25, graph and temporal search with re-ranking, and stores in Postgres with pgvector. It runs as cloud, embedded or self-hosted, and connects to Claude Code by MCP. Benchmarks are vendor-published. What data leaves the machine is not stated.

Here it would retrieve approximate, possibly stale facts, while our need is exact facts as of a commit that change within the step. A recall miss is silent. Its extraction step needs a model and sends project text to it. It adds infrastructure, and it costs tokens on every recall. The structured hand-off (proposals 7 and 9) and the graph (5) give deterministic retrieval with a stated staleness rule. **Recommendation:** do not adopt now. Revisit only for memory that spans months across steps, if the facts sheets outgrow being read whole.

## G. Literature (searched, not read in full)

- ACE, *Agentic Context Engineering* (arXiv 2510.04618): a context grown as itemized deltas by generator, reflector and curator roles, to avoid "context collapse" from rewriting. It supports append-only facts with checks over rewritten summaries.
- *Why Do Multi-Agent LLM Systems Fail?* (MAST, arXiv 2503.13657): includes inter-agent misalignment and verification failures. agent-world:S25's found-but-not-acted miss resembles these.
- LbMAS blackboard (arXiv 2507.01701): one shared board as the only channel. It is close to handoff.md, but on reasoning benchmarks.
- adapt.md item 4 (interaction between contextually related subtasks) fits B directly; title only.

PDFs worth sending, ranked: (1) ACE 2510.04618: how to keep a facts sheet from degrading over a step. (2) MAST 2503.13657: which hand-off failures are common, and does missing context explain them. (3) adapt.md #4: what passes between related subtasks. Anthropic's engineering posts "multi-agent research system" and "effective context engineering" are blog posts, not PDFs. A fetch can read them.

## Open questions for the owner

1. Should agents' final messages be capped (proposal 1), with full reports only in files?
2. Should a task review's found: about the task's own gap count as a finding (proposal 2)? It moves fixes earlier.
3. Hand-off by brief text, or by a SubagentStart hook (deterministic, but a settings change)?
4. Replace agent-world:S28's preparer with the warm implementer's note (9), or build both and measure?
5. Should the advisor stay in the step's session, or run only at small context?
   (Advisor contexts: the usage on advisor turns reads 107k to 495k, above the 278k session context. It appears to include the advisor's own input, so the per-call context is not measured here.)
6. Should the graph indexer be asked to include `.claude/tools`?
