# Batching and cache health in agent work — design

**Date:** 2026-11-24 · **Status:** written by Claude from the two studies whose options the owner approved on 2026-11-24 ("Proceed with implementation based on what we have so far"); the owner has not read this text itself · **Delivers through:** `/step` (S19) · **Evidence:** `docs/studies/2026-11-24-command-batching/study.md`, `docs/studies/2026-11-24-cache-health/study.md`

## 1. Intent

Agents spend most of their time and tokens on model round-trips and on cache
rebuilt after idle gaps, not on the work. Code Mode (one script runs many tool
calls) already raised implementer actions per turn from 1.18 to 3.57 and
reviewer from 1.23 to 2.53, but the planner barely moved (2.25 to 2.34). Cache
reads are ~96% of prompt tokens, yet cache writes are 39% of spend, and about
$146 of $171 re-written cache in the 24-day window came from idle gaps past the
cache lifetime. This step writes the working rules that close those gaps into
the text the agents and `/step` read.

## 2. Goals, non-goals, anti-goals

**Goals** (each is a rule in agent or skill text):
- G1 **Batch reads.** Before deciding, an agent gathers in one script every read
  and search the next decision could need, fanned out concurrently, and comes
  back only when a result changes the next step. Planner first; implementer,
  reviewer and saboteur too.
- G2 **Fail loudly in batches.** Inside a script, searches use the search tool
  the agent has (the fff MCP tools where granted, else the built-in `Grep`/`Glob`),
  never raw `grep`/`rg`/`find` through `$` (a hook refuses those, and a refusal
  inside a script reads as an empty result).
  Every inner result is checked for a refusal or error before the script acts on
  it. A script never writes a shell file and then runs it (that hides commands
  from the paid-run hook).
- G3 **Big output stays out of context.** Long output (test runs, logs, diffs,
  search hits) goes to a file under the ledger or scratchpad; the script returns
  a preview or a parsed summary and slices are read on demand.
- G4 **No idle past the cache.** A long build or test gets an explicit 240-second
  timeout (or is started unawaited) so the script returns and the agent waits
  with `Poll`; no agent sits more than about 4.5 minutes between model turns on
  one awaited command. A backgrounded command's result (via `Poll` or its output
  file) is always read before the agent reports a status. The rule must hold
  whether or not a dispatched script's automatic wait ends before the cache
  lifetime (that is unconfirmed).
- G5 **Fresh over cold resume.** A subagent (e.g. for a fix round) is resumed
  only within 5 minutes of its last turn; otherwise a fresh one is spawned with
  the findings, the plan path and the brief. Today `/step` cannot resume at all
  (`SendMessage` is not in its `allowed-tools`; S18 ruled revisions always spawn
  fresh), so as things stand G5 only confirms "always fresh". Gaining the warm
  resume needs `SendMessage` added to `/step`'s frontmatter: an owner decision
  the plan must raise, not make.

**Non-goals:** permission settings (the allowlist was done 2026-11-24, commit
3a23c9f); auto-mode settings; a between-task prompt queue; a 1-hour cache TTL
(measured net loss); hooks that enforce these rules; fixing the fff gate's
first-token weakness; a cargo-in-paid-run-worktree hook (both under study).

**Anti-goals:** rules that change what an agent decides, only how it gathers
and waits; any change to code, tests' behaviour, or the paid-run gate.

## 3. Constraints

- Text only: `.claude/agents/*.md` and `.claude/skills/step/SKILL.md` (and, if the
  builder chooses, one shared rules file they point to). Frontmatter tool lists,
  write guards and models do not change unless a rule needs a tool an agent
  lacks (then say so in the plan).
- `preflight.mjs` and the tool tests stay green.
- Paid-run safety rests on `paid-run-gate.sh`; nothing here weakens it.

## 4. Approaches

1. **Rules in the agents' and `/step`'s text (chosen).** Cheap, reviewable, and
   where each agent already reads its working rules.
2. **Hooks that enforce batching or timeouts.** Stronger, but they act on single
   calls and cannot judge "could this read be batched"; later, if the measure
   in section 5 shows the rules are ignored.
3. **Settings only (1-hour TTL, idle compaction).** The 1-hour TTL is a measured
   net loss; idle compaction's timing is unconfirmed. Dropped for now.

## 5. Measure

After this step, the next `/step` (S9's first child) is compared with the
studies' baselines: actions per model turn per agent type (the batching study's
appendix script) and cache re-writes after gaps (the cache study's scripts).
Recorded on S19 as evidence; no threshold, descriptive.

## 6. Left to the builder

Wording; whether the rules live in each agent file or in one shared file the
agents are told to read; examples in the text.
