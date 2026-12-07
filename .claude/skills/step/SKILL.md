---
name: step
description: Take one backlog step from premise to a merge on main through planner, implementer, reviewer and saboteur agents, recording rulings and evidence on the item.
argument-hint: [backlog id or what to build]
allowed-tools: Read, Edit, Write, Agent, Skill, mcp__codebase-memory-mcp__index_status, Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/validate-plan.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-check.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-write.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-measures.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/close-measures.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/spawn-wait.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/context-pack.mjs *), Bash(stat -c %Y *), Bash(git status *), Bash(git log *), Bash(git diff *), Bash(git add *), Bash(git commit *), Bash(git rev-parse *), Bash(git branch --list *), Bash(git worktree add *), Bash(git worktree list*), Bash(git worktree remove .worktrees/*), Bash(git merge --no-ff step/*), Bash(git merge --abort), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/workspace.ts *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/task-brief.ts *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/review-package.ts *)
---

Run `/step` for: $ARGUMENTS

## 0. Configuration gate

!`node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs --quiet --exit-zero`

Empty output above means clean. Any `- ✗` error printed there stops the command
(report it, offer to fix it) unless it provably cannot touch this step; then name
it, say why, and go on. "Probably unrelated" is not that. Then call
`mcp__codebase-memory-mcp__index_status` for this repo's project (its absolute path with
slashes as dashes, e.g. `home-lestairon-projects-agent-pipeline`)
yourself. The codebase-memory graph is optional but recommended. It is
**present** when that call reports the project indexed, and **absent** when it
reports it not indexed or the call fails (the server is not configured). When it
is absent, do not stop: tell the owner in one line `graph: absent — no codebase-memory index of this project; the planner and reviewer use text search. Indexing is recommended: ask to index this repository (index_repository).`,
then go on. Never index the project yourself. While it is absent, every `planner` and `reviewer` spawn
in this step is also told `graph: absent`, and 2.6 records the state in the ledger.

You orchestrate; you do not write code or re-read what an agent already read.
Pass paths and one-line summaries between agents, never one agent's full output.
Every spawn in sections 2 to 5, and a lane's catch-up spawns in section 7, passes `model` explicitly, per the table in section 4.
Batch your own work as the agents do: one script gathers the reads and tool runs
the next decision needs, and comes back only when a result changes it.
A trivial change (a typo, a comment, a run-note wording fix) skips this command.
Tools run as `node ${CLAUDE_PROJECT_DIR}/.claude/tools/<tool> … --root <worktree>`
once the worktree exists, so they act on the branch's files.

**Backlog writes.** Every item, ledger and index write this skill names, except the
step `## Summary`, `Change under test:` and new child items, is one call
`node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-write.mjs --root <worktree> <op> …`,
which replaces the hand edit and the separate `backlog-check.mjs` write run and commit. The ops:
- `item <id> --set <key>=<value> … [--unset <key> …]`;
- `evidence <id> --line <text> [--link <path>]`, or `evidence <id> --append <text>` (onto the close-out line);
- `decision <id> --ruling --what <w> --why <y> --cost <c>`, or `decision <id> --owner <text>`;
- `close <id> --sha <sha>` (closes the item and walks up its parents);
- `deferred <step id> --from-plan <plan path>`, `deferred <item id> --add --what <w> --from <path>[:<n>] --touches <t>,…`, `deferred <record id> --dismiss <reason>`;
- `ledger <dir> init --plan --branch --worktree --created --written` and `preflight --scope --what --finding` (the orchestrator creates the ledger with these two), `cost --step --agent --model --tokens --seconds`, `task --n --range [--review]`, `superseded --n --by`, `attempt --task --try --kind [--fault] [--prep] --why --review`, `rebuild`, `history --unit --event --why --source`, `measures --text --sha`, `owner <yes|no>` (`task`, `superseded` and `attempt` only for a ledger from before the reviewer's pass lines);
- `batch --json <JSON array of argv arrays>`, several ops in one call, one check and one write.
It is silent on success; on exit 1 it printed one JSON line and changed nothing, so read
that line and fix the call. It re-renders `.claude/backlog.md` and checks the result, so
no separate `backlog-check.mjs` write run is needed after it. `--commit <message> --paths …`
(before the op) commits exactly the files it changed, the index and the named paths.
Make each write inside the script that is already running for the next action: the script
that acts on a return (it spawns the next agent, or a fix round, or runs close-out) first
writes the returned spawn's cost row and, once the review is in, runs `ledger … rebuild` (the Attempts rows and `Task N:` lines, **Attempts.**); the close-out script makes all of close-out one `batch --json` with
`--commit`; the merge script runs `close`; a write is never in a turn of its own.

**Spawn labels.** Every Agent spawn's `description` is `S<id> T<n> <kind>`,
kind one of `implement`, `review`, `fix <k>`, `re-review <k>`, `saboteur`. A spawn
of no task is `S<id> plan`, `S<id> branch review`, `S<id> branch fix <w>` or
`S<id> branch re-review <w>`; a lane's measure and catch-up spawns use
`S<id> lanes measure`, `S<id> catch-up <k>` and `S<id> catch-up <k> review`. The
label is how `close-measures.mjs` joins a spawn to its task, so it is never free
text.

**Unit path.** When the item has `parent:`, the first line of every planner,
implementer and reviewer spawn prompt names the step once with its path from the
root, `S43 (S20 › S33 › S43)`. The path is read from the parent column of
`.claude/backlog.md`, or from the plan's `**Backlog item:**` line once the plan
exists. Later mentions use the bare id. The spawn's `description` label stays as
given above. A step with no parent is named by its id alone.

**Measures.** At close-out (section 6), before its commit, run
`node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-measures.mjs --from <the date the worktree was created> --to <now> --match .worktrees/<id>-<slug> --ledger <ledger dir>`
and paste its output as the `## Measures` block of `progress.md`, after `## History`.
Then add two lines under that block: `- text in force: <sha>` (from
`git log -1 --format=%h main -- .claude/agents .claude/skills/step`) and
`- owner: <yes|no|not asked>` (leave `not asked` until section 8's answer comes).
Add one `## Evidence` line on the item: the date, then the `--evidence` output, then a link to the ledger's `progress.md`.
Exit 1 ("no transcripts matched") is recorded as such, never as zeros. When the step
is S9's first child (`parent: S9`, no sibling closed), add the same evidence line to
S19's `## Evidence`, prefixed `S19 section 5 measure:`; for a lane, only the lane first in its `parallel:` line's merge order adds it. Numbers only: never paste
transcript text. Write the block with `backlog-write` `ledger … measures` and the
evidence line with `backlog-write` `evidence`.

**History.** When you act on an event that changes the plan's course, add one line
inside the `## History` block of the ledger's `progress.md` (add the heading if it is
missing), directly under its last line; keep every cost row inside the cost table and
every `Task N:` line where it is today, because a cost row placed after a later heading
is not read as cost and a stray line inside the History block is counted unreadable:
`- <YYYY-MM-DD> <HH:MM> <unit> <event>: <why> (<source file>)`, leaving out HH:MM when
the time is unknown, the unit a task (`T3`), `plan rev <r>` or `branch`. The events: plan revision, fix
round, escalation (a model tier up), re-specify or split, prep discarded, catch-up,
owner stop, report lost (section 4's spawn-and-wait paragraph); one line each, written when you act (no hook writes history). Commit each
plan revision on its own, the plan file only, with a message saying why; the ledger
itself is committed at close-out (section 6). The digest shows the last line for a step
in flight. Write each line with `backlog-write` `ledger … history`.

**Resume and printing.** When a session picks up a step already in flight (a new
session, after `/clear` or after a compaction), run
`node ${CLAUDE_PROJECT_DIR}/.claude/tools/step-resume.mjs --ledger <ledger dir>` and act on
its lines. When it says `next: branch review` or `next: close-out`, list the
`<ledger>/.markers/` directory (names only) before you spawn a branch review or a branch
fix wave: a `rev-branch-<w>` or `impl-branch-<w>` marker may already be waiting, and the
digest cannot show it. A lane lists it the same way before it spawns a build measurement
or a catch-up spawn, at any `next:`: the digest shows no `impl-measure-`, `impl-catchup-`
or `rev-catchup-` marker either. If one is there, act on it as **Spawn and wait.** says
instead of spawning again. For any marker found this way or shown by the digest, pass
spawn-wait as `--since` the mtime of the newest earlier marker for the
same task or wave (a marker with the same `-T<n>-`, `-branch-`, `-measure-` or `-catchup-<k>-` stem and a lower try or
wave number), or 0 when there is none: read an mtime with `stat -c %Y <marker>` (whole seconds),
multiply by 1000 and add 1000, which gives `--since` in whole epoch ms no earlier than
that marker's write (the whole seconds drop up to 999 ms, and spawn-wait reads a report
as fresh only when its mtime is at or after `--since`). Never print into your context a memory file, a directory listing
(that one listing excepted), a whole report or review, a diff, or a prompt template or skill
section you have already read: keep such text in a script variable, fill a template inside
the script, and return only a path, a count or the one line you need. Reading counts as printing when
the text comes back into your context: a `Read` call, or a script that returns or logs
the text; reading a file into a script variable and returning only a path, a count or
one line does not. Read a report or review
when a ruling, a concern or close-out needs it; agents keep their full context, so this limits
only what you print. Side questions about measures go to another session.

## 1. Premise (read-only, on the current checkout)

0. If `git rev-parse --show-toplevel` is not the main checkout (the session is
   inside a worktree), stop and tell the owner to open the session at the repo
   root: from a worktree session the write guard denies the planner's writes
   into the step's worktree.
1. Resolve the argument to an item in `.claude/backlog/items/`. If none fits, the
   item is created in section 2, `status: planned`, with the next free `S` id.
2. Stop and report if the item has no `spec` or the spec file is missing; if any
   step listed above this item in the generated index (`.claude/backlog.md`, whose
   rows `backlog-check.mjs` sorts by the queue key: the chain of orders from the
   root, so a child inherits its parent's place and 75.3 is above 90) is not
   `closed` and this item gives no `parallel:` reason (the item's ancestors,
   found by following `parent:`, do not count: they are the umbrellas it belongs
   to); if a plan already claims it (an item `plan:` field, or a file in
   the plans directory (.claude/paths.json key `plans`; default docs/superpowers/plans) whose `**Backlog item:**` names this id first; a
   split proposal, a file ending in `-split.md`, is not a plan); or if
   `git branch --list 'step/<id>-*'` or `git worktree list` shows one in flight,
   unless item 3 applies. A second lane is admitted by its `parallel:` line, as
   above; its scope check comes in 2.5, after its plan exists. A second session
   on the same id is still refused by that branch or worktree check,
   `parallel:` or not.
3. **A split under review.** If `git worktree list` shows a worktree on
   `step/<id>-*` and that worktree's copy of the item has `split:` set and
   `status: planned`, the step is a split proposal waiting for the owner (it may
   have waited days). Do not stop: skip sections 2.1 to 2.3, work in that
   worktree, read the proposal, the item's `## Decisions` and the owner's
   message, and continue at 2.8 (a revision), 2.9 (plan it whole) or 2.10
   (approval), as the message says; if it says none of these, present the
   parts again (as in 2.7) and stop.
4. **An umbrella.** If the item has `split:` set and its status is not
   `planned`, it was split: stop and name its children (the steps whose
   `parent:` is this id), their status, and the next one to run, in order.

## 2. Plan

1. Create the worktree: `git worktree add .worktrees/<id>-<slug> -b step/<id>-<slug> main`
   from the repo root. Everything from here on (plan, ledger, backlog edits,
   commits) happens in that worktree, on that branch, and merges together.
   Every agent is told the worktree's absolute path and works only there. The one
   exception is a lane's build-measurement `implementer`, which also runs in the
   throwaway worktree `.worktrees/<id>-measure` (**Lanes.**).
   A lane's worktree is cut only from a `main` on which every item its part
   depends on (the proposal's `**Depends on:**`, mapped through `**Becomes:**`)
   is `closed`; otherwise stop and report.
2. In the worktree, create the item if section 1 found none.
3. Spawn `planner` with the item path, the owner's request and the digest; for a
   child step (its item has `parent:`), also the parent's `split:` proposal path
   and the part (`P<n>`) the child came from; for a lane whose sibling lane is in
   flight (**Lanes.**), also the sibling's worktree path. For a child step, first run
   `node ${CLAUDE_PROJECT_DIR}/.claude/tools/context-pack.mjs --item <id> --root <worktree>`:
   exit 0 writes the pack in the ledger directory (.claude/paths.json key `ledger`;
   default .superpowers/sdd/context-packs/<id>.md) and prints its path;
   pass that path to the planner with the proposal path and the part. On exit 1,
   spawn the planner without a pack and say why in one line (the printed
   reason); on exit 2, stop and report.
4. If `premise` is `stale: <why>`, the planner wrote a plan with no tasks (or
   none at all). Stop, report why, the worktree left behind and its uncommitted
   files (the plan, if any, and the context pack, default .superpowers/sdd/context-packs/<id>.md,
   if 2.3 wrote it), and set nothing.
   If `premise` is `split: <proposal path>`, the planner wrote a split proposal
   and no plan: skip 5 and 6 and go to 7.
5. Run `validate-plan.mjs <plan> --root <worktree>`. Exit 1: send the findings
   back to the planner once; still failing, stop and report. Exit 2: stop.
   On exit 0, when the item has `parent:` and `parallel:` and a sibling lane is in flight
   (as the **Lanes.** paragraph defines it), read that sibling's plan `**Files:**` in its worktree;
   if both plans touch guarded scope (as the **Lanes.** paragraph defines it),
   stop for the owner before any task. Run this check once more after 2.6's commit,
   before the first task: a sibling with no plan yet runs it itself later, and when
   both lanes see each other's plan, both stop.
6. Set the item `in-progress` with `plan:` and `branch: step/<id>-<slug>`, run
   `backlog-check.mjs --root <worktree>` (write mode), and commit the plan, the
   item, `.claude/backlog.md`, the ledger, if created, and
   the context pack, default .superpowers/sdd/context-packs/<id>.md, if 2.3 wrote it. Set them with
   `backlog-write` `item`, its commit naming the plan, the ledger and the pack.
   When you create the ledger (here, if no earlier step did; `<dir>` is what
   `workspace <plan>` prints), run `ledger <dir> init` and the graph row in one
   `batch`: `ledger <dir> preflight --scope step --what "codebase-memory index" --finding "graph: absent"`,
   or `--finding "graph: indexed"` when section 0 found the graph present.
7. **Split proposal.** Run `validate-plan.mjs --split <proposal> --root <worktree>`.
   Exit 1: send the findings back to the planner once; still failing, stop and
   report. Exit 2: stop. Set the item's `split: <proposal path>` (status stays
   `planned`; no `plan:`), run `backlog-check.mjs --root <worktree>` (write mode),
   and commit the proposal, the item, `.claude/backlog.md` and
   the context pack, default .superpowers/sdd/context-packs/<id>.md, if 2.3 wrote it. Set it with `backlog-write`
   `item`, its commit naming the proposal and the pack. Then stop and
   present to the owner: the version; per part its title, covers, depends on,
   estimate and rule check; the worktree path; and that the backlog view shows
   the parts under the step. The worktree stays. The owner answers with
   comments (2.8), "plan it whole" (2.9) or an approval of a version (2.10).
8. **Revision.** Spawn `planner` with the proposal path, the item path and the
   owner's comments (always a fresh spawn, so no other tool is needed). It saves version N as `<base>/split-v<N>.md` in the ledger directory
   (`<base>`: the proposal's file name without `-split.md`) and rewrites the
   proposal as version N+1. Read the saved copy to confirm it exists, validate
   as in 2.7, commit the proposal and the copy together, and present the new
   version, naming the parts that changed. Partial approval is a revision: the
   parts the owner does not want become `**Becomes:** dropped — <reason>`.
9. **Plan it whole.** Remove the item's `split:` field; add the header line
   `**Status:** declined` to the proposal; add to the item's `## Decisions`
   `- <date> — owner — plan it whole; split proposal v<N> declined: [<proposal path>](<proposal path>)`;
   run `backlog-check.mjs --root <worktree>` (write mode) and commit. Write the item's two edits as one `backlog-write` `batch`
   (`item` unsetting `split`, `decision` with the owner line), its commit naming the proposal. Then spawn
   `planner` again with the item path, the owner's request, the digest and the
   instruction to plan the step whole, and continue at 2.4; a second `split`
   answer stops the step.
10. **Approval** (an explicit owner yes that names a version; anything less is
   a revision). In the worktree, on the branch:
   - for each part not dropped, in dependency order, create
     `.claude/backlog/items/<new id>-<slug>.md` with the next free `S` id (never
     a dotted id): `kind: step`, `status: planned`, `parent: <id>`, the parent's
     `spec` and `tests`, `order` the part's position among the parent's
     children, 1, 2, 3, … in dependency order (the queue key is derived from it,
     e.g. `75.1`; never the parent's order + n), an `## Evidence` line
     `- <date> — split from <id>, part P<n> of [<proposal path>](<proposal path>) v<N>`,
     an empty `## Decisions`, and a `## Scope` section naming the part's covers;
   - when the owner's approval names the pair of parts to run at once (two parts,
     neither depending on the other), write
     `parallel: "<C1> ∥ <C2>; share <files both parts' outlines or covers touch, or none>; merge order <first>, then <second>"`
     on both children's items, in this same approval commit, so it is on `main`
     before either lane starts. The reason names the pair, the files they share
     and the merge order: dependency order, then the guarded-scope lane first,
     then the lower `order`. `backlog-rules.mjs` exempts umbrellas only, so each child carries its
     own line. The proposal format does not change (spec §11);
   - fill each part's `**Becomes:**` with its new id (dropped parts keep
     `dropped — <reason>`), without changing the version;
   - add `- <date> — owner — split approved: v<N> of [<proposal path>](<proposal path>); children <ids>`
     to the parent's `## Decisions` and set the parent `status: in-progress`;
   - run `backlog-check.mjs --root <worktree>` (write mode, exit 0) and commit
     the new items, the proposal, the parent and `.claude/backlog.md`; write the
     parent's two edits as one `backlog-write` `batch` (`decision`, `item`), its
     commit naming the new items and the proposal;
   - merge as section 7's first paragraph says (same stops), but do not close
     the parent; remove the worktree if it is clean, as section 7 says.
   Report the children in order and the first to run; each then goes through
   `/step <child id>` as usual, in dependency order.

**Lanes.** A **lane** is a child step admitted to run beside one sibling by an
owner-named pair: both items carry the `parallel:` line of 2.10. Each lane runs
in its own `/step` session at the repo root. A sibling lane is **in flight** when `git worktree list` shows a worktree on `step/<sibling id>-*` and the sibling's item at the repo root is not `closed`. Its item and plan are read in that worktree, never on `main`: 2.6 writes `in-progress` and `plan:` only on the sibling's own branch, so `main` and this lane's worktree still show it `planned`. Read its item `.claude/backlog/items/<sibling id>-<slug>.md` there (`<slug>` from its branch) and the plan that item's `plan:` names; with no `plan:` there yet, it has no plan to check. 2.5's scope check and the planner's **Lanes.** paragraph (2.3) use this. Every commit a lane session makes on `main` (the one-off, the `builds:` line, section 7's close, section 8's owner answer) names each path it records (`git commit <paths>`), so it never takes in the other lane's staged edit. The one-off, for an umbrella
approved before lanes existed (its children have no `parallel:`): make one commit
on `main`, only after the owner's yes that names the pair, that adds the same
`parallel:` line to both children before the second lane starts. After the edit,
run `backlog-check.mjs --root <repo root>` (write mode, exit 0); the two items
and `.claude/backlog.md` go in that commit. There is one worktree per lane, cut
from a `main` that holds all its dependencies (2.1), and one build output
directory per worktree: the default inside it. Never give two lanes
one shared build output directory. Two concurrent full checks are measured before
the first lane pair: before the second lane of that pair starts its
tasks, spawn `implementer` (`sonnet`, marker `impl-measure-<try>.done`, as **Spawn and wait.** says) to run the plan's full check twice at once.
While both runs are live, the `implementer` samples `/proc/meminfo` every two
seconds and keeps the lowest `MemAvailable`. The measurement never runs in the
sibling lane's checkout. One run is in the second lane's worktree, with its default
target directory. The second run is in a detached throwaway worktree of the sibling
lane's branch, with that worktree's own default target directory: from the repo
root, run `git worktree add .worktrees/<id>-measure <sibling lane branch> --detach`
(`<id>` the second lane's id) before the spawn and
`git worktree remove .worktrees/<id>-measure` after its report. Its spawn prompt
names both worktrees' absolute paths, the second lane's and
`.worktrees/<id>-measure`'s, as the only two places it works. The `implementer` writes `lanes-build-measure.md` in the second lane's
ledger: each run's wall time and result, `MemTotal`, the lowest `MemAvailable`,
and whether either run failed for lack of memory, ending with a `## Summary` block. The runs fit when both pass and
the lowest `MemAvailable` stays at or above 20% of `MemTotal`. They do not fit
when either run failed for lack of memory or the lowest `MemAvailable` fell below
20% of `MemTotal`; only then is the line `builds: serialized`. A run that failed
for any other reason (a failing test, a build error) measures nothing: write no
`builds:` line, and once the lane's own full check passes again, measure again
with the next `<try>`. Add one
`## Evidence` line to the umbrella item in the repo root: the date, `builds: concurrent` when they fit or `builds: serialized`
when they do not, and the path of `lanes-build-measure.md` in backticks, not as a
link: the file is on the second lane's branch, and `backlog-check.mjs` fails an
evidence link to a path the repo root does not have. Run
`backlog-check.mjs --root <repo root>` (write mode, exit 0), then commit the
umbrella item and `.claude/backlog.md` on `main` in its own commit, before the
second lane starts its first task. Each lane reads the `builds:` line from the
repo root's copy of the umbrella item before it spawns an agent that runs a full
check. Only under `builds: serialized`, every agent that runs a full check in
either lane runs it as
`(flock 9 && <full check>) 9><repo root>/.worktrees/.full-check.lock`, and its
spawn prompt says so. Write it that way, never as a `flock <lock> <command>`
prefix: hooks must still see each command, and the lock
covers the whole chain. Only the full checks wait on the lock. The measurement is
done once per machine: a later pair reads the `builds:` line on its umbrella or on
an earlier umbrella and does not measure again. **Guarded scope** is the paths a
project lists in `.claude/rules/guarded-scope.md` `paths:`; when that file is
absent nothing is guarded. Of a pair, at most one lane at a time touches
guarded scope: its plan's `**Files:**` names a guarded path; 2.5 checks it, and
section 5 item 2 sends a range that changes one to the saboteur. Stops that
need the owner are presented together: a lane that stops for the owner reads the
sibling lane's `progress.md` (in the sibling's worktree until the sibling merges,
at the repo root after) and names any `owner stop` line in its `## History`
with no later line, in the same report, so the owner answers both lanes at once. The pilot is the
first eligible pair: the first approved pair
that meets the lane rules above. Nothing waits for a pair. The lane that merges
second is the lane whose sibling is already `closed` on `main` when it reaches
section 7; it can differ from the lane that started second (the one that measured
builds). The lane that merges second writes the umbrella's lanes marks in
section 8, on `main` at the repo root, never on its branch: one `## Evidence`
line with the spec §10.1 lanes marks — wall clock (the first lane's worktree
creation to the second lane's merge) against the lanes' summed durations (their
`## Measures`), catch-ups and conflicts (their History `catch-up` lines),
collision fixes after merge, the path `lanes-build-measure.md` in backticks or the
date of the earlier `builds:` line, and the owner's answer. By then both lanes
have merged, so both ledgers are on `main`.

## 3. Owner decisions

For each `OPEN` entry under the plan's `## Owner decisions`, decide it yourself
and write it to the item's `## Decisions` as
`- <date> — ruling — <what>; why: <reason>; cost if wrong: <cost>`, and mark the
plan entry with the date. Write it with `backlog-write` `decision` (a ruling). This does not stop the step. These do stop it, for the
owner: anything that spends money, deletes data outside the worktree,
contradicts a spec's "decided" line, or departs from an `[owner]` rule (a
`- R<n> ruling:` line in the plan's `### Readings` on a rule marked `[owner]`).

## 4. Tasks

The per-task mechanics (ledger, briefs, review packages, fix loop) are this
skill's own: its sequencing and caps apply; the agents spawned are the project's
`implementer` and `reviewer`, with the prompt templates in
`.claude/skills/step/templates/` (`implementer.md`, `task-review.md`,
`re-review.md`) as the prompt. The scripts are the project's own, in
`.claude/tools/sdd/`: `workspace`, `task-brief` and `review-package` below mean
`node ${CLAUDE_PROJECT_DIR}/.claude/tools/sdd/<name>.ts`.
Run them with `-C <worktree>`. For a lane, two steps of **Lanes.** come before
and during these tasks: when this lane is the second of the first lane pair
and no `builds:` line exists yet, the build measurement runs before its first
task; and before every spawn that runs a full check, read the `builds:` line from
the repo root's copy of the umbrella item, and under `builds: serialized` give the
spawn prompt the lock form.

**Ledger blocks.** In `progress.md` the cost table and the `Task N:` lines stay
where they are. After them come `## Attempts`, `## Summary`, `## History`,
`## Measures`, and any other block (carried minors) after those. Each row or
line goes directly under the last line of its own block, never after a later
heading: a row there is lost to its reader. The `Task N:` lines and the `## Attempts` rows are rebuilt from the review files (the Attempts paragraph below); never edit them by hand.

For each task, in order:

1. `task-brief <plan> <N>`; spawn `implementer` with the plan path, task number,
   brief path and digest, and also the paths of `task-<K>-review.md` for each
   task with a `Task K: complete` line (the reviewed sibling summaries: the last
   `## Summary` block of each), told to read them first, then the brief, which
   is unchanged; never pass a summary whose review has not returned. When the
   ledger holds `task-<N>-prep.md` (implementer N-1's note for this task), pass
   its path with its fate, as for summaries: never pass a note whose review has
   not returned; `used` passes the path; `stale` passes the path and the commit
   range of the fix commits on the task that wrote it (§8.3's N..N'), told to
   re-read what that range touched; `discarded` passes nothing. For every task
   but the last, also name the note path `<ledger>/task-<N+1>-prep.md` the
   implementer may write (when task N+1 is superseded, the next task in run
   order); the implementer decides whether that task depends on task N, and
   writes no note in saboteur scope. `BLOCKED` or `DONE_WITH_CONCERNS`: handle it as that
   skill says; a block it cannot clear stops the step.
2. Spawn `reviewer` with the plan path, task number, commit range, the
   implementer's report path and the implementer's `## Summary` (the last block
   of its report), and the digest. When `task-<N+1>-prep.md` exists after the
   implementer's return, also pass the note path; the reviewer checks it under
   `**Note check.**`.
3. `changes_requested` (as the reviewer wrote it or as **Hard checks.** makes it), or any `critical` or `important`: a fix round (implementer
   with the findings, then a scoped re-review). At most 3 fix rounds per task;
   past that, **At the cap.** applies. `pinned_values_unplanned` not empty is a blocker.
   Every fix round and re-review is a fresh spawn, given the plan path, the
   task's brief path and the review's path for the findings, plus item 2's
   inputs (task number, commit range, implementer's report, digest); never a
   resume. A fix-round implementer also gets its task's `## Attempts` rows and
   reads them first (what was tried and why it failed), then the reviewed
   sibling summaries, then the findings. The scoped re-review is given
   `task-<N>-review.md` and appends its section and a new `## Summary` there
   (never a new review file), so the last `## Summary` in that file stays the
   reviewed one. A
   subagent idle for more than 5 minutes has a cold cache, and resuming it
   re-writes its whole context, while a fresh spawn writes only its brief and
   what it re-reads; `/step`'s allowed tools leave out `SendMessage`
   in any case.
4. One commit per task. Record each spawn in the ledger's `progress.md` cost
   table: `step | agent | model | tokens | duration`,
   where the tokens cell is the spawn's final context size as the
   harness reports it (not usage: cache reads and writes are not in it), the step cell `T<n>` for
   the task's first implementer and `T<n> <pass>` for its other passes
   (`T<n> review`, `T<n> fix 2`), the duration in whole seconds as `<n> s` (a
   row the readers cannot read is counted as `cost rows unreadable` in
   `## Measures`). Write it with `backlog-write` `ledger … cost`.

**Hard checks.** Before you accept a review, read its `full_check`: missing,
`not run` or anything but `EXIT=0` makes the verdict `changes_requested`
whatever the reviewer wrote, and you record the fault it gives. A failing hard
check always blocks: the full check, `pinned_values_unplanned` not empty, the
saboteur's `checkout_untouched: false`, a failing `backlog-check` or
`validate-plan`. The gate covers every review: task review, scoped re-review,
branch review and fix-wave re-review. Each returns `full_check`, always as `EXIT=<n>` or `not run` with nothing after it. A branch review and a fix-wave re-review run the plan's full check itself, and so does a task review or a scoped re-review whose check record `check-record.mjs verify` does not accept; only a task review or a scoped re-review may return the record's `EXIT=0` after `check-record.mjs verify` accepts it, and its review file says so. The project's re-review template
(`.claude/skills/step/templates/re-review.md`) has the reviewer run the check
whenever the gate requires it. When
the gate overturns an approval, the task's Attempts row (Task 5) records the
review's `fault` if it gave one, else `unit`, with `why` saying `approved over
EXIT=<n>` (the rebuild writes it from the pass's lines). Soft findings keep today's weight (`critical` or `important` opens a
fix round); hard and soft add a floor and lower nothing.

**Attempts.** The `Task N:` lines and the `## Attempts` rows are rebuilt, never written row by row. After each review returns (task review, scoped re-review, fix-wave re-review) and after each plan revision at the cap, run `backlog-write` `ledger … rebuild` in the script that acts on it, in the same `batch` as that spawn's cost row. It reads `plan-path`, the plan, each `task-<N>-review.md`, which `task-<N>-prep.md` exist, and the cost table and `## History` already in `progress.md`. It rewrites only the `Task N:` lines and the `## Attempts` table (header row `| task | try | kind | fault | prep | why |` and its separator). It refuses, changing nothing, when a review pass lacks the reviewer's `range:`, `verdict:`, `fault:`, `why:` and `full check: EXIT=` lines (reviewer.md **Pass lines.**); a ledger from before those lines keeps its hand-written rows. A task is complete from its first pass that is approved with `full check: EXIT=0`, its range running from the first pass's `range:` base to that pass's tip. Each pass of a task is one row:
`try` is the pass number; `kind` is `first`, then `fix`. It is `escalate` when the cost table's `T<n> fix <k>` row is on a higher model tier than the try before it, and `re-specify` for try 5 when `## History` has a `T<n> re-specify:` line. A task the plan marks `**Superseded by:**` gets one more `split` row (the cap fallback, below). `fault` is the pass's `fault:` (`—` when approved); `prep` is filled only on task N+1's try-1 row (kind `first`), and only when `task-<N+1>-prep.md` exists: `used` when review N was approved with no fix round and no finding against the note or the summary; `stale` when task N's review has more than one pass outside a fix wave or a `- note` or `- summary` finding; `discarded` when `## History` has the line `T<N+1> prep discarded`, which you still write (`- <YYYY-MM-DD> <HH:MM> T<N+1> prep discarded: <why> (<source>)`) when a fix round's report lists `pinned_values_changed` or the plan was revised before task N+1 started (`discarded` wins over `stale`); every other row's `prep` is empty; `why` is the pass's `why:` line, ending with the review file, e.g. `| T<n> | <try> | fix | context |  | <why> (task-<n>-review.md) |`, and on task N+1's try-1 row `| T<n> | 1 | first | — | used | <why> (task-<n>-review.md) |`, `| T<n> | 1 | first | — | stale | <why> (task-<n>-review.md) |` or `| T<n> | 1 | first | — | discarded | <why> (task-<n>-review.md) |`. The cost table stays as it is (one row per spawn, `step | agent | model | tokens | duration`). A try that left no review pass has no row: its History `report lost` line records it. When `rebuild` refuses, its batch writes nothing: write the cost row on its own, then send the review back to a fresh scoped re-review told to add its pass lines, and rebuild again.

**At the cap.** When a task's third fix round leaves it failing, you may send it
back once, instead of stopping, as one of: **re-specify** (spawn `planner`,
`opus`, with the plan path, the task number, the choice, the task's review
files and its `## Attempts` rows; it rewrites the task's text in place; a fresh
implementer starts from it, its row kind `re-specify`) or **split** (the planner
keeps the old task's section with a `**Superseded by:**` first line and appends
new tasks with the next unused integers; the rebuild after the plan commit writes `Task <N>: superseded by <M>, <K>` beside the `Task N:` lines and a `split` row for the old task in `## Attempts`;
run the new tasks next, before the task that followed the old one, each
starting at try 1, kind `first`). Either is a plan revision, not a split
proposal: run `validate-plan.mjs <plan> --root <worktree>` on it, commit the
plan file on its own with a message saying why, and write the choice and its
reason to the item's `## Decisions` (`- <YYYY-MM-DD> — ruling — T<n> <re-specified or split> at the fix-round cap; why: <reason>; cost if wrong: <cost>`),
`## Attempts` and `## History`. The History line is `- <YYYY-MM-DD> <HH:MM> T<n> re-specify: <reason> (<review file>)` or `- <YYYY-MM-DD> <HH:MM> T<n> split: <reason> (<review file>)`; the rebuild reads the first to mark try 5 `re-specify`. Write the three as one `backlog-write` `batch`
(`decision`, `ledger … history`, `ledger … rebuild`). One fallback per task: a second failure at the
cap stops the step. A block only the owner can clear still stops the step.

**Amendment.** When a review of task N returns `approved` (after the hard
checks) and its `amend` is not `none`, act before task N+1 starts. First check the
tasks `amend` names against the `Task K: complete` lines of `progress.md`: a task
already complete is never amended, so if `amend` names one, write a History line
saying so and stop for the owner, with no planner spawn. Otherwise spawn `planner`
(`opus`) with the plan path, the task numbers `amend` names, the review path and the
digest, told to amend those tasks; run `validate-plan.mjs <plan> --root <worktree>` on
the result (exit 1: back to the planner once; still failing, stop the step); commit
the plan file on its own with a message saying which tasks and why; write the ruling
on the item's `## Decisions`
`- <YYYY-MM-DD> — ruling — T<K> amended after T<n>'s summary; why: <reason>; cost if wrong: <cost>`
and the History line
`- <YYYY-MM-DD> <HH:MM> plan rev <r> plan revision: amended T<K> after T<n>'s summary (task-<n>-review.md)`
(`<r>` the plan's revision number). A waiting note for task N+1 becomes `discarded`
(the plan was revised before it started). Record the planner spawn in the cost table
with step `T<n> amend`. Write the ruling, the History line and the cost row as one
`backlog-write` `batch` (`decision`, `ledger … history`, `ledger … cost`).

**Fix waves.** A fix round or a branch fix wave (section 5 routes branch findings here) is the same unit finishing its work, not a unit of its own and never a node. The fix implementer appends a new `## Summary` to `task-<N>-report.md` for each task it corrects (that summary replaces the task's in every reader). That summary stands alone: it restates the task's own end state in full, what the task's commits made the text or code do and what the fix changed, and never points at the block it replaces ("as in …"). The re-review appends the reviewed lines to that task's `task-<N>-review.md`. A fix that names no task's files appends its `## Summary` to the last task's report. The spawn prompt names the report of the lowest-numbered task whose files the fix names (the last task's report when it names none), and that path is the wave's `--report`. Write one collapsed History line per fix wave: `- <YYYY-MM-DD> <HH:MM> branch fix wave <w>: corrected after branch review: <what> (<brief>, <report>, <review>)`. The re-review's section in each corrected task's review file, headed `## Fix wave <w> re-review`, gives one `fix` row in `## Attempts` for each task it corrects, attributed by the files the fix names, through `ledger … rebuild`; a fix that names no task's files gets the History line only, no row. Write the History line with `backlog-write` `ledger … history`, then run `ledger … rebuild`. Ledger file names stay as today: no new file names.

**Model, on every spawn.** Pass `model` explicitly; an omitted model silently
inherits yours. The agent file's `model:` is only a default.

| Spawn | Model | Moves up when |
|---|---|---|
| `planner` | `opus` | — |
| `implementer` for a task | `sonnet` when the task's `**Files:**` names at most 3 distinct paths (Create, Modify and Test together; a path named twice counts once; read from the plan revision in force when the task's first implementer spawns), none in guarded scope (**Lanes.**), none ending `.mjs` outside `.claude/tools/tests/`, and none under `.claude/tools/backlog-view/` or ending `.css`; otherwise `opus` | the third fix round |
| first review of a task | the task's implementer model | `opus` when the plan names a pinned value the task changes (golden hash, schema version, bindings, prompt caps) |
| fix round of a task | the task's implementer model | the third fix round |
| re-review of a fix diff | `sonnet` | — |
| `saboteur`, whole-branch review | `opus` | — |
| branch re-review | `sonnet` | `opus` when the branch fix wave changed files of more than one task |

A task that needs a third fix round moves up a tier for that round. Never
`fable` unless the owner asks.

**Spawn and wait.** Every implementer and reviewer spawn in sections 4 and 5
names a marker `<ledger>/.markers/<name>` in its prompt, which the agent writes
as its very last action. Names are unique per spawn and never reused, because a
marker left by an earlier spawn would end a new wait at once:
`impl-T<n>-<try>.done` and `rev-T<n>-<try>.done` for a task, and for the
branch `rev-branch-<w>.done` (`w` 0 for the branch review, then the fix wave's
number for its re-review) and `impl-branch-<w>.done` (fix waves from 1). A lane's spawns outside sections 4 and 5
follow this paragraph too: `impl-measure-<try>.done` (report `lanes-build-measure.md`),
`impl-catchup-<k>-<try>.done` (report `catch-up-<k>-report.md`) and
`rev-catchup-<k>-<try>.done` (report `catch-up-<k>-review.md`). Each of those files
ends with a `## Summary` block, and a fix round or re-review appends a new one to the
same file; a fix round takes the next `<try>`; fix rounds number at most 3, then the step
stops (**At the cap.** does not apply), and the third round moves up a tier, as
**Model, on every spawn.** says. Their report lost line has unit `branch`, and each
spawn gets a cost row (`lanes measure`, `catch-up <k>`, `catch-up <k> review`,
`catch-up <k> fix <try>`). Never
name a marker this step has already named, whether or not its file exists under
`<ledger>/.markers/`: a spawn that never wrote its marker still used its name. A spawn
whose name is taken (a re-spawn after `LOST`, a re-review after one) takes the next
`<try>` or `<w>` above every one this step has named (the marker files there, and the
tries in `## Attempts`, the cost rows and the History lines for that task or wave). In
the same script as the Agent call, take `Date.now()` before it into a variable, keep
the Agent call's result in a variable, then await
`node ${CLAUDE_PROJECT_DIR}/.claude/tools/spawn-wait.mjs --marker <path> --report <report or review path> --since <that time>`
with `.nothrow()` and `.timeout(600000)`, so that exit 1 or 3 does not throw the
Agent call's result away, and return only its line, plus that result when it is
not `async_launched` (the hand-back shape: that result is the return). For an
`impl-branch-<w>` spawn the `--report` is the one **Fix waves.** names: the report of
the lowest-numbered task whose files the fix names, or the last task's report
when it names none. For a `rev-branch-<w>` spawn with w >= 1 the `--report` is the
`task-<N>-review.md` of that same task, the file its re-review appends to (see **Fix waves.**). Act on that line with the return (the notification's or the
hand-back's), whichever comes first; a notification for a spawn you have already
acted on is not acted on again and needs no `Poll`. On exit 3 (still waiting),
run spawn-wait again with the same `--since`, read from that variable, not `Poll`: that
time is already in the first script's code. On exit 2 (usage error) the call is wrong: fix the call
and run it again; it is not `LOST` and never gets a report lost line. On
`exitCode` null (the shell moved it to the background) or a refused command, one
`Poll`. On `LOST` (the marker came but the report or review file has no
`## Summary` written since the spawn), write the History line
`- <YYYY-MM-DD> <HH:MM> T<n> report lost: <marker> (<report>)` (unit `branch` for a
branch spawn) and spawn the same role fresh, as a fix round would. This text
assumes that the orchestrator's cache lasts the whole in-script wait (A4) and,
for its cost claim only, that the agent's notification may arrive in the same
turn as the script's result (A1). The planner and the saboteur are spawned and
awaited as before.

## 5. Whole-branch review

Skip for a one-task plan.

1. `review-package <plan> <branch base> HEAD`, then spawn `reviewer` (`opus`) on
   the whole range with the plan path, the range, the package path, the ledger
   directory, the digest and the marker `<ledger>/.markers/rev-branch-0.done`
   (the next free `<w>` if that name is taken, as **Spawn and wait.** says), told
   to read every task's reviewed summary as `reviewer.md`'s **Branch review.**
   says and to return its full contract: `verdict`, `full_check`, `critical`,
   `important`, `minor`, `pinned_values_unplanned`, `fault`, `summary`.
   Findings go through the fix loop of section 4.
2. If the range changes a guarded-scope path (**Lanes.**), spawn `saboteur` with the plan path, range and digest. A
   surviving mutant is a finding: a test is added for it, through the fix loop.
   `checkout_untouched: false` stops the step.
3. `pinned_values_unplanned` not empty is a blocker.

## 6. Close-out, one commit

After the last fix (task fix rounds and branch fix waves done), write the step's
own `## Summary` in `progress.md`, in the block order of section 4: five lines in
the form of `.claude/agents/implementer.md`'s **Summary**, under its writer rules,
drawn from the reviewed task summaries (the last `## Summary` of each
`task-<N>-review.md`) and the branch review. There is one step summary: a later
fix edits that block in place.

**Measures file.** Before the close-out commit, after `## Measures` is written, run
`node ${CLAUDE_PROJECT_DIR}/.claude/tools/close-measures.mjs --from <the date the worktree was created> --to <now> --match .worktrees/<id>-<slug> --ledger <ledger dir> --root <worktree>`.
It writes `<ledger>/measures.csv`, which goes into the close-out commit with the
ledger. Its exit 1 is recorded as a History line `branch measures not recorded: no transcripts matched`,
never as zeros; exit 3 stops close-out for the owner (the saved file holds more
than the transcripts now do). Numbers only: never paste transcript text.

**Change under test.** A child step of S34 (`parent: S34`) changes one thing in
pipeline text or tools, and close-out makes sure its item's `## Scope` holds one
line `Change under test: <what>`, or `Change under test: none` for a step that
changes no pipeline text or tool, before `close-measures.mjs` runs (it copies the
line into each row).

For the lane that merges second, the close-out writes nothing on the umbrella
item; its lanes marks are written on `main` in section 8 (see **Lanes.**).

**Deferred records.** Close-out writes records under `## Deferred` on this item
(add the heading at the end of the item file if it is missing) for each minor of
the branch review that no fix wave fixed and each bullet of the ledger's
`## Carried minors (deferred)` block. Close-out writes one record where a
branch-review minor and any carried bullets have identical text after their
`MINOR:`, `branch:`, `branch-fix-<n>:`, `task-<n>:` or `fix-<n>:` prefix; its
`from:` is the first such ledger line. Carried bullets with identical text after
those prefixes make one record the same way when no review minor matches them.
Compare the text after the prefix with a leading list marker (`- ` or `* `) and
a trailing ` — check: hard` or ` — check: soft` tag removed, so a minor written
without a `MINOR:` line still matches its carried bullet.
Every other minor and bullet gets its own record. Ids continue from the item's
highest `D<n>` and are never reused. The fields are:

- `from:` the review or ledger file, with `:<line>` after the closing backtick
  for a ledger line;
- `touches:` the backticked paths and this spec's `§` sections the finding
  concerns, at least one (`unknown` is for back-fill records only). Paths are
  repo-relative (`.claude/core/lib/deferred-match.mjs`, never
  `deferred-match.mjs`): a bare file name parses but never meets a plan's
  `**Files:**`. Write `§` sections only when the item has `spec:`: they are read
  as that spec's sections, and `backlog-check` rejects them on an item without
  one ("touches: §N needs the item's spec:"). A finding that names no path or
  section touches the `**Files:**` paths of the task it was found in; a
  branch-review finding tied to no task touches the sections on the plan's
  `**Spec:**` line when the item has `spec:`, else the plan file's own path;
- `rule:` when one applies;
- `state: <YYYY-MM-DD> — open`.

For each `taken` line in the plan's `## Deferred records`, on the item that
holds that record, set its state to
`state: <YYYY-MM-DD> — taken by <id>` (`<id>` is this step's id). For each
`left` line, add this field line under the record, with the plan line's reason:
`left by: <YYYY-MM-DD> — <id> — <reason>`. A record is never deleted: one that
will not be taken is closed with
`state: <YYYY-MM-DD> — dismissed (<reason>)`. `backlog-check` checks every
record (format, ids, `taken by` and `left by` naming real steps) and warns when
three closed steps have left an open one. Apply the plan's lines with
`backlog-write` `deferred … from-plan`, write each new record with
`deferred … add` (it picks the next id) and close one with `deferred … dismiss`.

A new record looks like this, its field lines indented two spaces:

~~~text
## Deferred
- <id>-D<n> — <what the finding says, one line>
  - from: `<ledger>/<plan>/branch-review.md`
  - touches: `.claude/core/lib/deferred-rules.mjs`, §5.12
  - state: <YYYY-MM-DD> — open
~~~

On the item: an `## Evidence` line naming the commit range and the ledger's
`progress.md`, the section 3 rulings if not already there, status `built`.
`git add` the ledger directory (its `.gitignore` keeps the `*.diff` packages
out). Run `backlog-check.mjs --root <worktree>` (write mode); it must exit 0.
Commit the item, every item whose records changed, `.claude/backlog.md` and the
ledger. Make all of it one `backlog-write` `batch` with the commit, in the
close-out script: `evidence`, `decision`, `item`, `deferred … from-plan`,
`deferred … add`, `ledger … measures`, the ledger as a path.

## 7. Merge

**Catch-up.** For a lane, before the merge command below and only when
`git log --oneline <lane branch>..main` prints anything: (1) spawn
`implementer` (`sonnet`, marker `impl-catchup-<k>-<try>.done`, k from 1, as
**Spawn and wait.** says) with a catch-up brief: in the lane's worktree,
`git merge --no-ff --no-commit main` (a merge, not a rebase: the recorded task ranges and
the kept branch stay valid, §14); a conflict only in generated files is
resolved by regenerating them, never by hand; a conflict in a
`.claude/backlog/items/` file where both sides only added lines (two `left by:`
lines on one record, two evidence lines) is resolved by keeping both sides' lines,
with `backlog-check` exit 0 after (3); on any other conflict,
`git merge --abort` and report `BLOCKED`; (2) re-measure every pinned value
the plan names (golden hash, schema version, bindings, prompt caps) and
regenerate generated files; (3) regenerate `.claude/backlog.md` with
`backlog-check.mjs --root <worktree>` (write mode, exit 0), then commit the merge
with the regenerated files and the index in it (the catch-up commit), with the
message `Merge main <short sha> into step/<id>-<slug> (catch-up <k>)`; (4) run the full check (under `builds: serialized`, in the lock form
of **Lanes.**) and write `catch-up-<k>-report.md` in the ledger, ending with a `## Summary` block.
Then (5) spawn `reviewer` (marker `rev-catchup-<k>-<try>.done`) on the catch-up diff (the merge commit against the
lane's previous tip), `sonnet` unless the catch-up diff touches guarded scope, then `opus`,
given the other lane's summary (the `## Summary` of its ledger `progress.md`,
at the repo root once it has merged, else in its worktree; else the last `## Summary` of its latest `task-<N>-review.md` there, else "none yet") and the expected new pin values, as `reviewer.md`'s
**Catch-up review.** says; its findings go through the fix loop of section 4;
(6) spawn `saboteur` when the catch-up diff touches its scope (section 5's
paths); (7) go on to the merge, and repeat from (1) if `main` moved meanwhile.
A lane writes no `## Evidence` line on the umbrella item on its branch: the
`builds:` line (**Lanes.**) and the lanes marks (section 8) are committed on
`main` at the repo root, so `main`'s umbrella edits never meet a lane edit
there and the abort rule does not fire on them. A pinned value moved only by
the catch-up: the planner amends the plan's Pinned values as a plan revision,
with a History line naming the merge; a pinned value under a guarded-scope path
moved by it stops the step for the owner before merging (§14). Each catch-up is one line in `## History`:
`- <date> <HH:MM> branch catch-up: merged main <short sha> into the lane; <pins moved or none> (catch-up-<k>-report.md)`.
Because catch-up runs after the close-out commit (section 6), its ledger files
(`catch-up-<k>-report.md`, `catch-up-<k>-review.md`, the History line) and any
pin plan revision are committed on the lane branch before the merge command below,
with the message `<id> catch-up <k>: merged main <short sha>`; a pin moved by
the catch-up updates the step summary's `safe:` line in place in that commit;
`## Measures` is not re-run (the 10.1 lanes marks count catch-ups from
History). Merge order: dependency order, then the guarded-scope lane first, then the lower `order`, as a
tie-break when both are ready together, not a wait (§14).

**Base check.** For a lane, after the catch-up and before the merge command
below, run `git log --oneline step/<id>-<slug>..main`. Empty output means the
catch-up base is `main`'s tip: go on to the merge. Any output means `main`
moved: catch up again (**Catch-up.**, from (1)), then run this check again.
Never merge a lane otherwise.

In the checkout that has `main` (the repo root): `git merge --no-ff step/<id>-<slug>`.
If that checkout is not on `main`, or the merge would touch files with
uncommitted changes there, stop and report; never stash, reset or check out
over them. On any conflict, `git merge --abort`, stop and report; do not
resolve it. No push.
Then set the item's frontmatter `status: closed` and `commit: <merge sha>` (hex,
the merge's tip), add a dated evidence line, and, when the item has
`parent: <P>` and every other step whose `parent:` is `<P>` is already
`closed`, also set `<P>`'s `status: closed` and `commit:` to the same merge
sha and add to `<P>` the evidence line
`- <date> — closed with its last child; children <ids>` (the last child closes
its parent, in the same commit). Walk up: if `<P>` has its own `parent:` and
every child of that one is now `closed`, close it the same way (status
closed, commit the same merge sha, the same evidence line listing its
children), and repeat to the top. Then run `backlog-check.mjs --root <repo
root>` (exit 0), and commit the item, every parent item file you closed
(name each one explicitly) and `.claude/backlog.md` on `main`. Close with `backlog-write` `close` and its commit,
in the merge script; it walks up. Keep the branch: it is
the record of the merged work, and the item's `branch:` names it. Remove the worktree only if it is clean, with
`git worktree remove <path>`, never `--force`. With the graph present (section 0), if
`index_status` still shows the old commit a minute after the merge, re-index; with
`graph: absent` there is nothing to re-index.

`backlog-check` reports a parent left open after its last child closed
(`umbrella-open`) and a parent closed while a child is open (`umbrella-closed-early`).

## 8. Report

To the owner, briefly: what changed (commit range), the rulings and their cost
if wrong, the minors deferred, and the ledger path.
Ask the owner: "could you follow this step from the backlog view as it is now (its ladder, changes, safe line and history)?" Section 8 runs after the merge, so record the
answer on `main`: set the `- owner:` line under the ledger's `## Measures` block, add the
answer to this step's `## Evidence` line on the item, run
`backlog-check.mjs --root <repo root>` (write mode), and commit the ledger, the item and
`.claude/backlog.md` together on `main` with the message `backlog(<id>): owner answer`.
Write both with one `backlog-write` `batch` (`ledger … owner`, `evidence … append`)
and that commit message.
For the lane that merges second (**Lanes.**), also ask the owner "can I track two
lanes?" and add to the umbrella item, on `main` at the repo root, its lanes marks
line: one `## Evidence` line with wall clock against the lanes' summed durations,
catch-ups and conflicts, collision fixes after merge, `lanes-build-measure.md` in
backticks (never as a link) or the date of the earlier `builds:` line, and that
answer. Run `backlog-check.mjs --root <repo root>` (write mode, exit 0) after
that edit, and commit the umbrella item file (name it explicitly) with the
ledger, the item and `.claude/backlog.md` in the same `backlog(<id>): owner answer`
commit on `main`.
