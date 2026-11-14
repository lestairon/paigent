# Development pipeline for agent-world — design

Date: 2026-11-10. Status: awaiting owner approval. Nothing here is built yet.

Lines marked **(owner)** are the owner's decisions from the 2026-11-10
conversation. Lines marked **(my call)** are the author's defaults; the owner has
seen most of them in summary but has not ruled on each. Everything under "Left to
the builder" is open.

## 1. Intent

agent-world's v0 has been built for ten days by one long-running session under a
goal ("Implement v0 with a subagent-driven approach"). The work is good; the
record of it is not. The project's state lives in that session's context, which
has been compacted several times, and in files no new session knows to read.

The owner's words: context management, decisions, memories, changes and the
roadmap feel messy. A new session "wouldn't have info about the project", would
not know the linked artifacts, and would have to rediscover code, plans and
commits.

The pipeline exists so that **any session, including a restarted goal, knows the
project's current status within its first minute and spends its time and tokens
on the task, with no rediscovery and no inferring status from code.** **(owner)**

Enforcement (guards, caps, gates) is secondary. It is included where it protects
the record or the money, not for its own sake.

## 2. Where things stand today (verified 2026-11-10)

- No `CLAUDE.md` and no `.claude/` in the repo.
- Working process, inherited from the superpowers skills: spec in
  `docs/superpowers/specs/` → plan in `docs/superpowers/plans/` → per-task brief,
  report and review plus a `progress.md` ledger under `.superpowers/sdd/<plan>/`
  → whole-branch review → paid run → result note in `bench/results/` → planning
  brief for the next plan.
- The ledgers are tracked only in part. `.superpowers/` is listed in
  `.git/info/exclude`, so nothing is added by default; six ledger directories
  (92 files, 22 of them diff packages, 2.0 MB) were added by hand. The ledgers
  for v0-C store/server/console, most of D1 economy, v0-D and the D1 retry
  fixes exist only as untracked files in individual worktrees.
- Decisions live in four places: "decided" tags in the design artifact, "Owner
  decisions" sections in plans, "Ruling:" lines in ledgers, and
  `docs/decisions/0001-state-store.md`.
- The design artifact (https://claude.ai/artifact/XjJenUYGovPpmtrLeDYG18,
  draft 7) and the economy tracker are linked only from chat and from each
  other. `docs/design/agent-world-design.html` is a repo copy with no note of
  which draft it is.
- `main` was fast-forwarded to `7b7e408` (the approved D1 retry tip) on
  2026-11-10 and is indexed in codebase-memory as
  `home-lestairon-projects-agent-world`. A root `.cbmignore` keeps the worktrees
  out of the graph.
- The D1 shock run, attempt 2, is ticking from the `v0-c2` worktree. The goal
  session is live in `.worktrees/d1-retry`.

## 3. Goals

1. A fresh session learns the current step, what is running, what is next, and
   any anomalies from a digest of a few lines injected at session start.
2. Status is a checked claim. A tool fails when a stated status contradicts the
   repo, so a session can trust the digest without re-verifying it.
3. One place records what was decided about a piece of work, by whom, when, and
   at what cost if wrong.
4. Code awareness comes from the code graph, queried on demand and kept current
   by tooling. **(owner)**
5. Work runs through two commands, one for code and one for paid runs, and the
   goal uses them.
6. Paid runs never start without the owner's approval. **(owner)**

## 4. Non-goals

- A written architecture document or an entry file describing the architecture.
  **(owner: "I do not want an entry file with information about the
  architecture")**
- A human-readable map of the code, such as anmar's atlas. Deferred: "for now,
  only the first kind". **(owner)**
- A human gate on every plan, as anmar and MIA have.
- MIA's backlog triage, staleness timers, park/erase/resume, mem0 promotion, the
  Sonnet-first trial, or submodule handling.
- Changing how plans are written. The existing plan format stays.

## 5. Anti-goals

- **A status file that is confidently wrong.** A session trusts it and skips the
  looking that would have caught the error. Any status the tooling cannot check
  must be labelled as unchecked or left out.
- **Bookkeeping as a separate chore.** If the record is updated only when
  someone remembers, it will rot. Updates happen inside the commands' close-out.
- **Gate hooks that build in a worktree's `target/` while a paid run uses it.**
  The run executes `target/release/lab`; a concurrent cargo build there can break
  a run that is spending money.
- **A pipeline that stops the goal for things the owner did not ask to see.**

## 6. Constraints

- Rust 1.99.1 workspace; `module/` is outside the workspace and is checked with
  `--manifest-path module/Cargo.toml`.
- The owner's global precedence rule: a project pipeline outranks skills. Once
  this exists, superpowers skills supply substance inside its steps and do not
  replace its sequencing.
- Commits need no confirmation; pushing does. (Owner's global instructions.)
- `.env` is never read by an agent; `~/projects/agent-world-data` is written only
  by the run command.
- Subagents cost startup tokens; none is spawned for a single lookup.

## 7. Design

### 7.1 The backlog: status, roadmap and decisions

Modelled on MIA's `.claude/backlog/`, reshaped. MIA's is a queue of some 250
small independent items; this one holds a handful of large ordered steps and the
criteria that judge them. **(owner asked for MIA's backlog to be assessed for
this case; the reshaping is my call)**

- **Items** live in `.claude/backlog/items/<id>-<slug>.md`. Two kinds:
  - `step`: a piece of building (for example C2, D1 economy, v0-E).
  - `criterion`: something v0 has to prove, taken from section 5 of the design
    artifact (for example "the economy holds under shocks").
- **Frontmatter:** `id`, `title`, `kind`, `status`, `order`, and where they
  apply `spec`, `plan`, `branch`, `tests` (the criteria a step is judged by).
  Statuses for a step: `planned`, `in-progress`, `built`, `closed`. For a
  criterion: `open`, `met`, `failed`.
- **Body sections:**
  - `## Evidence`: dated one-line entries, each linking a commit range, a ledger
    file, or a run note in `bench/results/`.
  - `## Decisions`: dated entries, each tagged `owner` or `ruling`. A ruling
    names what was decided, why, and the cost if wrong, in the form the ledgers
    already use. This replaces hunting through plans and ledgers; the plan and
    ledger keep their own copies as the detailed record.
  - `## Open questions`.
- **A check tool** with three modes, as in MIA:
  - `--summary`: at most 8 lines, runs no git, writes nothing, always exits 0.
  - `--check`: exits 1 on a contradiction. At minimum: an item names a plan,
    spec, note or branch that does not exist; a step is `closed` but its branch
    is not an ancestor of `main`; a criterion is `met` with no evidence line
    linking an existing run note; two items are `in-progress` at once without
    saying why.
  - write mode: regenerates the index.
- **The index** is `.claude/backlog.md`: a generated table of items in order.
  Nobody hand-edits the generated region.
- **Session start** runs `--summary` through a SessionStart hook and injects the
  result. This is the whole of what every session is told up front. The digest
  also names any run in progress (see 7.5).

### 7.2 Links

`.claude/links.md`: the design artifact, the economy tracker, the v0-E spec and
the state-store decision record, each with one line saying what it is and which
source wins on conflict. The design artifact already states that the v0-E spec
wins where they differ; that goes here. The repo copy of the design is labelled
with its draft number. **(my call)**

### 7.3 Code awareness

- The codebase-memory graph is the only architecture source. No agent brief, rule
  file or backlog item describes the architecture in prose. **(owner)**
- Planner and reviewer briefs say: query the graph first; read a file only for
  text the graph does not carry.
- The planner pastes the excerpts it pulled into the plan, and later agents are
  told not to re-read those files. (From anmar and MIA.)
- Each approved step merges to `main`, where the index lives, so the graph
  follows the work. **(my call)** Preflight checks that the project is indexed
  and that `main` is not behind the branch being closed.

### 7.4 `/step`: change the code

For anything whose result is commits. Not for a typo, a comment or a wording fix;
those are done directly.

1. **Preflight.** Config matches the repo; backlog `--check` is clean or its
   findings provably do not touch this step; the graph is indexed. Refuse to
   start otherwise.
2. **Premise check.** Open the step's backlog item. Confirm the spec exists, the
   steps it depends on are closed, and no existing plan already covers it. If the
   request matches no item, create one.
3. **Plan.** A planner writes `docs/superpowers/plans/<date>-<slug>.md` in the
   existing format (Global Constraints, Review Focus, tasks with files, rules,
   named failing tests and commit message, Owner decisions, Rulings). A validator
   checks the sections are present.
4. **Tasks.** For each task: one implementer, then a read-only reviewer that
   runs the tests itself. One commit per task. Fix rounds are capped; at the cap
   the lead stops and reports.
5. **Whole-branch review**, on the most capable model, plus a mutation pass on
   ledger, Spark metering and state-hash code in a throwaway worktree with its
   own target directory. Skipped for a one-task plan.
6. **Close-out**, in one commit: evidence and decision lines on the item, status
   moved, index regenerated, ledger files added. Then merge to `main` and let
   the graph refresh.

Design decisions the plan surfaces (a cap raised, a golden hash re-pinned, a
constant changed) do not stop the step. They are recorded as rulings on the item
for the owner to read afterwards. **(owner: "let's allow the autoclassifier take
that decision")** The permission classifier still stops risky actions on its own
terms.

Pinned values keep one protection: a golden hash or cap constant may change only
if the plan names that change, and the reviewer checks this. **(my call)**

### 7.5 `/world-run`: spend money to get evidence

The name avoids the built-in `/run` skill. For when the question is whether the
world behaves, not whether the code is right. Its result is a result note.

1. **Preconditions.** The step under test is merged; the database name is fresh;
   earlier state is moved to `~/projects/agent-world-data/`; the secret-leak
   script is clean; the remaining key budget covers the estimate plus
   certification.
2. **Dry run and certification.**
3. **Owner approval, always.** Show the estimate, the cap and the stop rules.
   This is enforced by a permission rule on the paid invocation of
   `scripts/run-real.sh`, not by the classifier and not by an instruction an
   agent could skip. **(owner)**
4. **Run.** Write a small run marker (database, state dir, worktree, cap, start
   time) that the session-start digest reads and that tells gate tooling which
   `target/` not to touch. Remove it at the end.
5. **Result note** in `bench/results/`, then an evidence line on each criterion
   the run tested, moving it to `met` or `failed`.
6. **Findings** become a planning brief for the next `/step`.

### 7.6 Rules

Path-scoped rule files, loaded only when matching files are touched, taken from
the constraints the D1 plans already carry: `world-core`, `cognition` and
`store-rows` stay pure and wasm32-buildable; BTree collections only there; no
`as` casts; no `unwrap` or `expect` outside tests and `main`; other agents' text
always inside `<world_data>`; the cache-stable prompt prefix; golden hashes
re-pinned only to exact measured values.

A root `CLAUDE.md` exists but is short: what the project is in two sentences, the
two commands and when to use each, the pointer to the digest, links and rules,
and "query the graph for code". No architecture.

### 7.7 Tracking the ledgers

Every `.superpowers/sdd/<plan>/` is tracked by default, not by remembering to
force-add it: `progress.md`, briefs, reports and reviews. The `review-*.diff`
packages are ignored, and the 22 already tracked are untracked again; they are
reproducible from git and are the bulk of the size. **(my call)**

### 7.8 The goal

- The goal is a Stop hook scoped to one session. It cannot be edited from
  outside; the owner sets it again.
- Switch at a plan boundary: the D1 shock run and anything it triggers finish
  under the current process. v0-E, which has a spec and no plan, is the first
  `/step`.
- The restarted session is opened at the repo root so it loads the new
  configuration.
- Suggested goal text: "Every v0 item in `.claude/backlog/` is closed or met
  with linked evidence, `backlog-check --check` passes, and all work since this
  goal was set went through `/step` or `/world-run`."

## 8. What is taken from where

| Source | Taken | Left out |
|---|---|---|
| MIA backlog | Item files with dated evidence, checked status, generated index, session-start digest | Triage, staleness timers, lanes, registry of retired ids |
| MIA `/ticket` | Premise check before planning, forwarded excerpts, hard caps, close-out bookkeeping | Three human gates, one commit per ticket, path-guarded test-writer, park and resume, memory promotion |
| anmar | Preflight that refuses a stale config, plan validator, write-scope guards, mutation pass, path-scoped rules | Human gates, the atlas, the findings register |
| agent-world today | Plan format, per-task review with a commit each, ledgers, run notes, planning briefs | Nothing |

## 9. Left to the builder

- The language of the check tool. Node is on the machine and MIA's tool is a
  reference; a dependency-free script is the default.
- The exact contradiction rules beyond the minimum in 7.1.
- The seed items. Proposed: steps C1, C2, D1 economy, D1 retry fixes, v0-E; one
  criterion per thing section 5 of the design says v0 proves (the agent loop
  works; Spark rations thinking fairly; the economy holds under shocks; agents
  have something to talk about besides their backstories). The alpha exit
  criteria in the same section belong to a later phase and are not seeded. The
  owner confirms the seed list when it is first generated.
- Agent files, their models and their tool grants. Reviewers are read-only.
- Fix-round cap (the current process allows up to five; anmar and MIA allow two
  implementer spawns).
- How gate builds avoid a live run's `target/`: a separate `CARGO_TARGET_DIR`,
  or refusing to build while a run marker exists.
- Whether per-edit checks are worth having at all in a Rust workspace, where
  they are slow. The default is none, with checks at task end.

## 10. To verify while building, not assumed

- That agents, hooks and settings load from the directory a session is opened
  in, so a session opened at the root and working in a worktree gets the root's
  configuration.
  **Verified 2026-11-11 for the first half:** a one-shot session opened at the
  repo root after the merge had the two digest lines in its context. A session
  opened inside a worktree loads that worktree's copy of `.claude/`, which is
  the branch's version, not `main`'s.
- The paid-run gate. **Verified 2026-11-14 by probing the library and the hook
  with command strings:** the paid forms are `certify`, `run` and `resume` of
  `scripts/run-real.sh` and of `scripts/run-worlds.sh`, and the lab binary with
  `--openrouter` and no `--dry-run`; `dry-run`, `resume-check`, `fill-delta` and
  `run-worlds.sh check` are free. The gate is a PreToolUse hook
  (`.claude/hooks/paid-run-gate.sh`) returning an "ask" decision. Still to
  confirm at the first real `/world-run`: that the prompt appears with the
  auto-mode classifier on; if not, the `permissions.ask` fallback in the plan's
  Task 1 Step 11.
- That the graph's background refresh picks up a merge to `main` without a
  manual re-index.
- That `spike/state-store` (13 commits not on `main` in that form) is fully
  superseded before anyone deletes it.

## 11. Order of building

1. Backlog items, check tool, index, session-start digest, links file, short
   `CLAUDE.md`, ledger tracking. This alone delivers goals 1 to 3.
2. Rules and `/step`.
3. `/world-run` and the approval rule.
4. Restart the goal.

Step 1 can be built while the D1 run is live, because it runs no cargo.
