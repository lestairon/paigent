# Short agent returns and a smaller orchestrator

Date: 2026-11-25. Status: under study. Nothing here is decided.
Scripts (not committed): scratchpad orch-study/ (audit.py, comp2.py, turns.py, adv.py).
Window: the resumed agent-world:S25 session 40e67f0c, 16:26 to 17:50 UTC (T4 review to merge). 70 orchestrator turns, all claude-sonnet-5-5.

## Answer

1. Short returns are a small lever. agent-world:S25's 15 returns were about 15k tokens and cost about 0.4M later reads (est.) of the window's 13.5M. The earlier study's 58k and 2.9M are wrong: its classifier counted the orchestrator's own script output as agent results.
2. Returns are already short. agent-world:S24's agent text added the output contract and the 5-line Summary. Implementers return 0.4k to 0.7k tokens, reviewers 1.1k to 1.5k. That block is also what the owner reads in the unit pane.
3. The script-side filter (shape iv) cannot work here. An Agent call in a script returns only `async_launched`. The final message arrives later, whole, as a task-notification. No script ever holds it.
4. The biggest measured lever is turns, not returns. After each spawn the orchestrator took one turn only to wait: 14 such turns re-read 2.81M (measured). A spawn script that waits on the agent's marker file would remove most of them.
5. Next: what the orchestrator printed itself. Resume orientation printed about 31k tokens (memory files, a hook's refusal text, a directory listing, four reports): about 1.9M later reads (est.).
6. If returns change at all, change them by outcome (shape iii), and keep the Summary block. Status-only for all (shape ii) saves about 0.3M. One extra orchestrator turn costs 0.2M to 0.28M.
7. Orchestrator on Sonnet: agent-world:S25's resumed orchestrator already was Sonnet. Its one wrong ruling was caught by the advisor and the owner. Rulings and fix briefs need a guard before this becomes the rule.

## A. Every agent-world:S25 return (resumed window), measured

Return = the agent's final message as delivered in the task-notification (chars/3.6). Carry = tokens x orchestrator turns left before the merge.
"Opened file" = the orchestrator printed that agent's report or review into its context afterwards.

| Return | model | tokens | status | turns to next spawn | carry | opened file | acted on |
|---|---|---|---|---|---|---|---|
| T4 review | opus | 1343 | approved | 4 | 75k | yes (16:31) | Attempts row, minors carried |
| T5 implement | sonnet | 377 | DONE_WITH_CONCERNS | 8 | 20k | yes | concern -> ruling -> fix brief |
| T5 review | sonnet | 1262 | changes_requested | 11 | 56k | yes, twice | fix brief, Attempts, ruling |
| T5 fix 1 | sonnet | ~500 | DONE | owner stop | ~20k | no | held for the owner's model question |
| T5 fix 2 (narrow) | sonnet | 661 | DONE | 2 | 22k | no | re-review spawn |
| T5 re-review | sonnet | 1149 | approved | 2 | 36k | no | Attempts row |
| T6 implement / review | sonnet | 615 / 1196 | DONE / approved | 2 / 2 | 18k / 32k | no | spawn next; Attempts |
| T7 implement / review | sonnet | 455 / 1478 | DONE / approved | 2 / 3 | 11k / 34k | no | spawn next; Attempts |
| T8 implement / review | sonnet | 414 / 1496 | DONE / approved | 2 / 5 | 8k / 27k | no | spawn next; Attempts |
| Branch review | opus | 1447 | changes_requested | 4 | 19k | yes, 3 times | fix wave brief, History |
| Fix wave 1 | sonnet | 1429 | DONE | 2 | 13k | no | re-review spawn |
| Re-review fix wave | sonnet | 1355 | approved | 7 | 9k | yes | close-out, merge |
| **All 15** | | **~15k** | | | **~0.4M** | 5 of 15 | |

- How returns arrived: as `<task-notification>` in a queued_command attachment, the whole final message in `<result>`. The Agent call inside the REPL script got only `async_launched` (checked on all 15).
- From T6 on the orchestrator acted on the return alone. It opened a file only for changes_requested, the concern, and close-out. Its bookkeeping scripts read the review files without printing them (near zero context).
- agent-world:S24 for contrast: returns were 136 to 213 tokens (prose verdict plus path), and a driver script (`self.runStep`) waited on marker files: about one orchestrator turn per return.
- Where the full text lives. Implementer: task-N-report.md. Reviewer: task-N-review.md, branch-review.md. Planner: the plan file; its return (about 1.1k) is a description only. Saboteur: no Write tool, so its return is the only copy (agent-world:S25 spawned none). General-purpose study agents: their file.

### Shapes replayed against the 15 returns

| Shape | tokens saved | carry saved | items missing | extra file reads | extra turns (est.) |
|---|---|---|---|---|---|
| (i) today | 0 | 0 | none | 0 | 0 |
| (ii) status + path + Summary lines, all returns | ~10k | ~0.3M | reviewers' minor counts and findings (Attempts "why", fix briefs) | 2 to 4 (T5 review, T5 concern, branch: already opened today) | 0 to 2 |
| (iii) by outcome: short when approved and nothing open; findings inline otherwise | ~8k | ~0.25M | none in agent-world:S25 | 0 | 0 |
| (iv) filter in the orchestrator's script | 0 | 0 | — | — | not possible: no script holds the return |
| (v-a) spawn script waits for the marker | 0 tokens of returns | **~2.8M** (14 wait turns, measured) | none | 0 | **-14** |
| (v-b) mod `session.receive` consumes the notification; a script prints the parsed status | ~12k | ~0.35M | depends on parser | 0 | 0; unverified that it works |

Break-even. A return of r tokens carried n more turns costs about r x n. Today r is about 1k and n about 27: about 27k per return. One extra orchestrator turn costs the whole context: about 190k on average, 280k near the end. So a shape that adds more than about one turn per step loses. (ii) risks that; (iii) does not.

## B. Effects, one row per shape

M = measured, E = estimated, U = unknown. Basis in brackets.

| Shape | history | readability (owner) | speed | output quality | token spend |
|---|---|---|---|---|---|
| (i) today | full: reports, ledger, jsonl (M) | Summary block in the pane; owner said it helped (M, owner) | baseline: 4 to 16 s from return to next spawn, T6 to T8 (M) | baseline (M: 1 ruling narrowed, 1 branch fix wave) | 13.5M window (M) |
| (ii) | unchanged: files are the durable copy (E) | worse: the pane shows status only unless it reads files (E) | slower when a read is needed: +1 turn each, ~10 to 20 s (E) | risk: rulings written from a status line; ACE's collapse case if the file is not opened (E) | -0.3M, +0.2M per extra turn (E) |
| (iii) | unchanged (E) | same as today for findings; shorter for clean passes (E) | unchanged (E) | unchanged: findings stay inline (E) | -0.25M (E) |
| (v-a) | unchanged (E) | unchanged (E) | the same or faster: one turn fewer per spawn (E); a script times out at 10 min, T7 took 9 min (M) | unchanged (E) | -2.8M upper bound (M turns; E that all are removable) |
| (v-b) | unchanged if the report file exists; saboteur would lose its only copy (E) | unknown (U) | unknown (U) | depends on the parser (U) | -0.35M (E) |

## C. What entered the orchestrator's context (agent-world:S25 resumed window)

Context went from 36k to 284k; cache writes 291k in all (M). Carry = tokens x turns left (E, chars/3.6).

| Source | tokens added | later reads caused | cuttable? |
|---|---|---|---|
| Start prefix (system prompt, tools, CLAUDE.md, memory index) | 36k | 2.5M | mostly needed; MCP instructions and skill listing (9k) repeat each session |
| Wait-only turns after each spawn (a turn kind, not a source) | ~0 | **2.81M** (14 turns at 114k to 254k, M) | yes: (v-a) |
| Script output printed at resume (evals 2 to 11) | 31k | ~1.9M | mostly: memory files 6k, fff hook refusal text 6k, ls 5k, four reports 8.5k |
| Process text printed: implementer and review templates, SKILL sections | 12k | ~0.4M | yes: a tool builds briefs from files |
| A diff of T5's SKILL.md change printed whole | 8.5k | ~0.43M | yes: reviewers read diffs |
| Owner side question "compared to agent-world:S24" (measures) | 7k | ~0.3M | send to another session |
| SKILL.md and other skill text | 11k | ~0.75M | partly: sections 2 and 3 are dead weight at resume |
| Its own scripts (briefs, ledger edits, spawns) | 20k | 0.6M | partly: bookkeeping and brief-building by tools |
| Agent returns | 15k | ~0.4M | a little: shape (iii) |
| Advisor results (6 calls) | 7k | 0.22M | needed |
| Advisor input: each call forwards the whole history | ~1.25M input (E: the advisor turns show ~2x context) | — | timing: call at small context |
| Hooks, reminders, other attachments | ~10k | ~0.6M | little |
| Thinking and unattributed (output 79k, visible text and code ~21k) | ~135k incl. tokenizer error | ~2M to 4M (U: whether earlier thinking stays in context is not verified here) | unknown |

Options per large source:
- **Wait turns (2.8M).** A /step spawn helper spawns, then waits in the same script for the role's marker file (`.markers/impl-N.done`, `rev-task-N.done`; they exist today) up to ~9.5 minutes, and prints one line. The notification lands while the script runs, so both arrive in one turn. agent-world:S24's driver did this and ran about one turn per return. Unit-testable (fake marker files). Unverified: that the harness always groups them; measure wait-only turns.
- **Resume orientation (1.9M).** A resume script prints a fixed digest: progress.md Task lines, the last Summary blocks, the next action. Never print memory files, listings or reports whole. The fff hook's refusal text (~6k) is the owner's global hook; shortening it helps every session.
- **Briefs built by a tool (0.4M to 0.6M).** A script fills the brief from the plan, the ledger and the role template, and prints only its path and size. Unit-testable.
- **Ledger bookkeeping scripts.** Cost rows, Attempts rows from the review's fields, History lines, the hard-check gate. Mechanical, unit-testable, and they take judgement load off the orchestrator.
- **Session boundaries.** A fresh session per step held agent-world:S25's start at 36k, but it still reached 284k. A boundary inside a step (after the branch review) would restart near 40k. Its cost: the resume digest plus a cold cache (~40k writes).
- **Compaction.** Claude Code has `/compact [focus]`, PreCompact hooks and a minimum auto-compact window of 100k (guide report, verified). S1 compacted between agent-world:S25's plan and T1. A summary replaces the history: ACE's collapse case (F). Use it only at step boundaries.
- **Advisor timing.** Six calls at 107k to 495k (M). Each forwards everything. Calls before the planner spawn and before rulings cost less if rulings go to a fresh Opus spawn given paths.
- **Verified Claude Code features** (guide report, not re-checked): SubagentStart `additionalContext`; PostToolUse `updatedToolOutput` (does not help: Agent's content is a short note under hand-back); mods `session.receive` can consume a message, origin task-notification (UNVERIFIED for our case); Workflow scripts keep agent results in variables (verified in docs; not available here).

## D. Orchestrator on Sonnet, implementer and reviewer on Opus

Model of the orchestrator's own messages (M): session e86b3b11 (agent-world:S20 to agent-world:S24, agent-world:S25 plan and T1 to T4) claude-opus-5-5 throughout; session 40e67f0c (agent-world:S25 from the T4 review) claude-sonnet-5-5 throughout.

Logged mistakes, attributed:

| Mistake | Who made it | Evidence |
|---|---|---|
| T5 fix brief sent at 16:39:02 with no advisor check, against the memory rule | Sonnet orchestrator | owner's 16:39:06 "consult the advisor"; advisor at 16:39:15 |
| Over-broad ruling "merge by meaning", narrowed to identical text | Sonnet orchestrator; advisor narrowed it at 16:46 | History 11:39 and 11:50 lines; one extra fix spawn (52.5k) and its re-review |
| Model mix without a stated warrant (owner, 16:45) | both: Opus also mixed opus and sonnet in agent-world:S21 to agent-world:S25 T1 to T4 | SKILL's model table makes it a per-spawn judgement |
| Wrong cost figures (58k, 2.9M) | an Opus study subagent, not an orchestrator | this audit |
| Cryptic model note | not located in the window | — |

Judgements /step asks of the orchestrator, and the risk on a smaller model:

| Judgement | where | risk on Sonnet | guard |
|---|---|---|---|
| Rulings on OPEN owner decisions and on implementer concerns | §3, §4 | high: agent-world:S25's wrong ruling | fresh Opus ruling spawn or advisor before any ruling; ruling lines reviewed in the re-review |
| Fix brief wording | §4 | high: it carries the ruling | built from the review file by a tool |
| Re-specify or split at the cap | §4 | high, rare | Opus planner already does the rewrite |
| Branch findings into fix waves | §5 | medium | route all critical/important by rule |
| Model per spawn | §4 table | medium | write the rule as a table lookup by touched paths |
| Hard-check gate, fault, Attempts rows, cost rows | §4 | low: mechanical | scripts |
| Merge, conflict stop | §7 | low | scripts already stop |
| Owner report and pane wording | §8 | medium: readability | template |

Cost (list prices, platform docs 2026-11-25): Opus 5.5 input $4, cache write $5, cache read $0.20, output $20 per MTok; Sonnet 5.5 half of each. The agent-world:S25 window (13.2M reads, 0.29M writes, 79k output) is about $2.84 on Sonnet, $5.68 on Opus. Subscription usage limits may weight models differently: not known here. Caches are per model: a switch mid-session re-writes the whole context (284k is $0.7 to $1.4).
Confounds: one step per model; Sonnet implementers ranged 97k to 836k tokens, Opus 484k to 662k, on different tasks; the Opus orchestrator ran agent-world:S21 to agent-world:S24 through a driver script, the Sonnet one by hand. The data cannot separate model from method.

## E. Measurement and rollback for the build

| Axis | metric (tool) | agent-world:S25 baseline | reverse if |
|---|---|---|---|
| Tokens | orchestrator cache reads per spawn; wait-only turns; context at close (step-measures, new fields) | 13.5M / 16 spawns = 0.84M; 14 wait turns; 284k | reads per spawn not lower after 2 steps |
| Turns | orchestrator turns per return (step-measures) | 2.0 from T6 to T8; 4 to 11 at T4 and T5 | above 2.5 with no owner questions |
| History | every spawn has a cost row and an Attempts row; backlog-check passes (script) | 12 rows over 8 tasks, 0 unreadable | any missing row |
| Readability | owner's yes or no to "could you follow this step from its unit pane?" (Measures block) | yes | a no |
| Speed | seconds from a return to the next spawn (transcript) | median ~6 s, T6 to T8 | median doubles |
| Quality | rulings narrowed or reversed by advisor, reviewer or owner; owner interventions; branch findings already in a task review (ledger, by hand) | 1 ruling narrowed; 2 owner interventions; 1 branch fix wave | any wrong ruling that reaches a commit unreviewed |

One or two steps cannot detect: a change in ruling quality (agent-world:S25 had about three rulings), a shift under 20% in tokens (task size varies more), or a slow loss of readability.
Unit-testable: the spawn-and-wait helper, return parsers, brief builder, ledger scripts, measures fields. Not unit-testable: ruling quality, whether short returns change what the orchestrator does, readability.

## F. Papers (owner-supplied; read in ranges)

- **ACE** (arXiv 2510.04618, ICLR 2026). §2.2 and Fig. 2: when an LLM rewrites an accumulated context whole, it can collapse (18,282 tokens to 122, accuracy 66.7 to 57.1, below the no-context 63.7). §3.1: itemized deltas merged by "lightweight, non-LLM logic". §4.7: lower cost and latency than full rewrites.
  - Supports: keep full reports in files and keep findings inline (shape iii); never let a summary be the only copy. Our Summary block is written by the agent next to a full report, not rewritten from it, so the collapse case does not apply to returns, except the saboteur's (no file).
  - Applies most to **compaction** of the orchestrator: a summary replaces the history. Use compaction only at step boundaries, if at all.
  - Supports deterministic ledger scripts (its non-LLM merge).
  - Setting differs: one agent's playbook adapted over many benchmark queries (AppWorld, finance), not hand-offs within one step.
- **MAST** (arXiv 2503.13657, NeurIPS 2025 D&B). 1600+ traces from 7 frameworks. Inter-agent misalignment is 36.9% of failures (§4, FC2), but withholding information (FM-2.4) is 0.85% and ignoring another agent's input (FM-2.5) 1.9%. Insight 2 (p. 7-8): protocol or context fixes alone are often not enough; message content must fit what the receiver needs. Insight 3: multi-level verification; superficial checks miss errors.
  - Supports: shape (iii) over (ii). A status line withholds what the orchestrator needs for a ruling (FM-2.4 by design).
  - Supports: agent-world:S25's real miss (T8's found: line approved, re-found by the branch review) is FM-2.5 and FM-3.2-like, and was not caused by return size. The earlier study's proposal 2 addresses it; shorter returns do not.
  - FM-1.4 (loss of conversation history) and FM-2.1 (reset) warn against mid-step compaction and session breaks without a resume digest.
  - Setting differs: GPT-4o-era frameworks (ChatDev, MetaGPT and others) on program and math benchmarks; no file ledger, no independent reviewer that re-runs checks. Rates do not transfer.

## Recommendation, lowest risk first

1. **Measure first, in the same build:** step-measures fields for wait-only turns, return tokens, printed script-output tokens, advisor calls with context, context at close. No behaviour change. Unit-testable.
2. **Spawn-and-wait helper (v-a):** one script spawns and waits on the marker, prints one line. Saves up to 2.8M per step (measured turns). History, returns and pane unchanged. Reverse if wait-only turns do not fall.
3. **Resume and print hygiene:** a resume digest script; no whole memory files, templates, diffs or reports printed; side questions in another session. About 1.5M to 2.5M (est.).
4. **Ledger bookkeeping and brief-building scripts:** fewer orchestrator turns and tokens (0.3M to 0.6M, est.), and less judgement on the orchestrator. Unit-testable.
5. **Returns by outcome (iii), only after 1 to 4:** about 0.25M; keep the Summary block. Do not adopt status-only (ii). The saboteur keeps a full return or gains a file.
6. **Sonnet orchestrator, guarded:** rulings and fix briefs go to a fresh Opus spawn or the advisor before they are sent; the brief builder writes the rest. Saves about half the orchestrator's price (~$2.8 per agent-world:S25-sized step at list prices). Reverse on any unreviewed wrong ruling.
7. **Advisor at small context:** before the planner spawn and before rulings. With (6), a ruling spawn given paths replaces the late-context advisor calls.

## Open questions for the owner

1. Should the spawn helper wait in the script (agent-world:S24's driver did) even though a script ends at 10 minutes, so a long agent still costs one wait turn?
2. May the global fff hook's refusal message be shortened? It printed ~6k tokens into this orchestrator.
3. For rulings under a Sonnet orchestrator: advisor call, a fresh Opus ruling spawn, or the owner?
4. Should the saboteur write its report to a file, so its return can shrink like the others?
5. Is a session boundary after the branch review acceptable, with a resume digest?

## Orchestrator check, 2026-11-25 (spot-check from the session, then reconciled with the advisor)

Where this section differs from the text above, use this section.

- Confirmed (measured): 15 returns, 55.4k chars (about 15.4k tokens). 15 orchestrator requests had Poll as their only action: 2.95M reads, 27k writes. One of them also did real output, so "14 wait turns, 2.81M" holds.
- Advisor (measured, replaces the estimate in C): 5 calls, not 6; 0.864M uncached input and 63k output on claude-opus-5-5; 105k to 217k each. Requests that contain an advisor call read the context twice because the orchestrator continues after it. That second read is not advisor input.
- Prices (from search snippets of the pricing page): Opus 5.5 $4 input, $20 output, $0.20 cache read per MTok; Sonnet 5.5 $2, $10, $0.10.
- At those prices (estimate): the Sonnet orchestrator cost about $2.8 in the window; its advisor calls about $4.7; its wait turns about $0.36. **Wait turns lead in tokens; advisor calls lead in price.** How subscription limits weigh these is not known.
- So "a Sonnet orchestrator costs half" covers the orchestrator's own requests only. Guard calls come out of that saving. Advisor use in the Opus-orchestrated part of agent-world:S25 was not measured.
- Ruling guard (estimate): an advisor call at 200k context is about $1.1; a fresh Opus ruling spawn given file paths about $0.2. Recommendation 7 ranks much higher than written. This does not argue for dropping the advisor.
- Attribution, corrects D: the "214k" figure (16:40) and the "orchestrator cheaper" claim (17:52, after the merge) were the Sonnet orchestrator's. The 58k and 2.9M figures were the earlier study agent's: a separate error. The owner's "what are you doing" arrived at 16:39:06 inside the window, so the unclear note before it was Sonnet's too.
- Open question 1 may rest on a wrong limit: the script tool's text says time inside awaited calls does not count toward a script's limit, and a shell command can be given up to 2 hours. Measure in the build.
- Build risk: this session's docs agent reported by a hand-back message plus a separate notification; agent-world:S25's agents and this study's agent reported inside the notification. A spawn-and-wait helper must handle both.
- Still unattributed: about 135k of context growth. Make it a measurement field in the build.

## What contradicts the earlier study

- Its 58k of kept agent results and 2.9M of reads were mislabelled: about 15k and 0.4M are returns; the rest is the orchestrator's own printing (now in C).
- Its proposal 1 saving (2.5M) is about 0.3M. Its proposal 3 (hygiene) is larger than it estimated, and wait turns (2.8M) were not in it.
- Its line "agents should return one status line and a path": the audit says no; returns are already near the Summary shape, and findings must stay inline.
