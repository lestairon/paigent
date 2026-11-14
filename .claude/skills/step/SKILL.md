---
name: step
description: Take one backlog step from premise to a merge on main through planner, implementer, reviewer and saboteur agents, recording rulings and evidence on the item.
argument-hint: [backlog id or what to build]
allowed-tools: Read, Edit, Write, Agent, Skill, mcp__codebase-memory-mcp__index_status, Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/validate-plan.mjs *), Bash(node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-check.mjs *), Bash(git status *), Bash(git log *), Bash(git diff *), Bash(git add *), Bash(git commit *), Bash(git rev-parse *), Bash(git branch --list *), Bash(git worktree add *), Bash(git worktree list*), Bash(git worktree remove .worktrees/*), Bash(git merge --no-ff step/*), Bash(git merge --abort), Bash(ls -d ~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts), Bash(~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts/*)
---

Run `/step` for: $ARGUMENTS

## 0. Configuration gate

!`node ${CLAUDE_PROJECT_DIR}/.claude/tools/preflight.mjs --quiet --exit-zero`

Empty output above means clean. Any `- ✗` error printed there stops the command
(report it, offer to fix it) unless it provably cannot touch this step; then name
it, say why, and go on. "Probably unrelated" is not that. Then call
`mcp__codebase-memory-mcp__index_status` for `home-lestairon-projects-agent-world`
yourself; if the project is not indexed, stop.

You orchestrate; you do not write code or re-read what an agent already read.
Pass paths and one-line summaries between agents, never one agent's full output.
Every spawn in sections 2 to 5 passes `model` explicitly, per the table in section 4.
A trivial change (a typo, a comment, a run-note wording fix) skips this command.
Tools run as `node ${CLAUDE_PROJECT_DIR}/.claude/tools/<tool> … --root <worktree>`
once the worktree exists, so they act on the branch's files.

## 1. Premise (read-only, on the current checkout)

0. If `git rev-parse --show-toplevel` is not the main checkout (the session is
   inside a worktree), stop and tell the owner to open the session at the repo
   root: from a worktree session the write guard denies the planner's writes
   into the step's worktree.
1. Resolve the argument to an item in `.claude/backlog/items/`. If none fits, the
   item is created in section 2, `status: planned`, with the next free `S` id.
2. Stop and report if the item has no `spec` or the spec file is missing; if any
   step with a lower `order` is not `closed` and this item gives no `parallel:`
   reason; if a plan already claims it (an item `plan:` field, or a file in
   `docs/superpowers/plans/` whose `**Backlog item:**` is this id); or if
   `git branch --list 'step/<id>-*'` or `git worktree list` shows one in flight.

## 2. Plan

1. Create the worktree: `git worktree add .worktrees/<id>-<slug> -b step/<id>-<slug> main`
   from the repo root. Everything from here on (plan, ledger, backlog edits,
   commits) happens in that worktree, on that branch, and merges together.
   Every agent is told the worktree's absolute path and works only there.
2. In the worktree, create the item if section 1 found none.
3. Spawn `planner` with the item path, the owner's request and the digest.
4. If `premise` is `stale: <why>`, the planner wrote a plan with no tasks (or
   none at all). Stop, report why and the worktree left behind, and set nothing.
5. Run `validate-plan.mjs <plan> --root <worktree>`. Exit 1: send the findings
   back to the planner once; still failing, stop and report. Exit 2: stop.
6. Set the item `in-progress` with `plan:` and `branch: step/<id>-<slug>`, run
   `backlog-check.mjs --root <worktree>` (write mode), and commit the plan, the
   item, `.claude/backlog.md` and the ledger, if created.

## 3. Owner decisions

For each `OPEN` entry under the plan's `## Owner decisions`, decide it yourself
and write it to the item's `## Decisions` as
`- <date> — ruling — <what>; why: <reason>; cost if wrong: <cost>`, and mark the
plan entry with the date. This does not stop the step. These do stop it, for the
owner: anything that spends money, deletes data outside the worktree, or
contradicts a spec's "decided" line.

## 4. Tasks

Load `superpowers:subagent-driven-development` and follow its substance for the
per-task mechanics (ledger, briefs, review packages, fix loop), with these
overrides: this skill's sequencing and caps win; the agents spawned are the
project's `implementer` and `reviewer`, with that skill's prompt templates as
the prompt. Its scripts `sdd-workspace`, `task-brief` and `review-package` are in
`ls -d ~/.claude/plugins/cache/*/superpowers/*/skills/subagent-driven-development/scripts | sort -V | tail -1`.
Run them with `-C <worktree>`.

For each task, in order:

1. `task-brief <plan> <N>`; spawn `implementer` with the plan path, task number,
   brief path and digest. `BLOCKED` or `DONE_WITH_CONCERNS`: handle it as that
   skill says; a block it cannot clear stops the step.
2. Spawn `reviewer` with the plan path, task number, commit range, the
   implementer's report path and the digest.
3. `changes_requested`, or any `critical` or `important`: a fix round (implementer
   with the findings, then a scoped re-review). At most 3 fix rounds per task;
   past that, stop and report. `pinned_values_unplanned` not empty is a blocker.
4. One commit per task. Record each spawn in the ledger's `progress.md` cost
   table: `step | agent | model | tokens | duration`.

**Model, on every spawn.** Pass `model` explicitly; an omitted model silently
inherits yours. The agent file's `model:` is only a default.

| Model | When |
|---|---|
| `sonnet` | a mechanical or single-file task; a scoped re-review of a small fix diff |
| `opus` | the planner; design judgment or multi-file integration; anything touching ledger, Spark-metering or state-hash code (so the saboteur); the whole-branch review; review of a risky diff |

A task that needs a third fix round moves up a tier for that round. Never
`fable` unless the owner asks.

## 5. Whole-branch review

Skip for a one-task plan.

1. `review-package <plan> <branch base> HEAD`, then spawn `reviewer` (`opus`) on
   the whole range. Findings go through the fix loop of section 4.
2. If the range changes `crates/world-core/src/ledger*`, Spark metering or the
   state hash, spawn `saboteur` with the plan path, range and digest. A
   surviving mutant is a finding: a test is added for it, through the fix loop.
   `checkout_untouched: false` stops the step.
3. `pinned_values_unplanned` not empty is a blocker.

## 6. Close-out, one commit

On the item: an `## Evidence` line naming the commit range and the ledger's
`progress.md`, the section 3 rulings if not already there, status `built`.
`git add` the ledger directory (its `.gitignore` keeps the `*.diff` packages
out). Run `backlog-check.mjs --root <worktree>` (write mode); it must exit 0.
Commit the item, `.claude/backlog.md` and the ledger.

## 7. Merge

In the checkout that has `main` (the repo root): `git merge --no-ff step/<id>-<slug>`.
If that checkout is not on `main`, or the merge would touch files with
uncommitted changes there, stop and report; never stash, reset or check out
over them. On any conflict, `git merge --abort`, stop and report; do not
resolve it. No push.
Then set the item's frontmatter `status: closed` and `commit: <merge sha>` (hex,
the merge's tip), add a dated evidence line, run `backlog-check.mjs --root <repo root>` (exit 0),
and commit the item and `.claude/backlog.md` on `main`. Keep the branch: it is
the record of the merged work, and the item's `branch:` names it. Remove the worktree only if it is clean, with
`git worktree remove <path>`, never `--force`. If `index_status` still shows
the old commit a minute after the merge, re-index.

## 8. Report

To the owner, briefly: what changed (commit range), the rulings and their cost
if wrong, the minors deferred, and the ledger path.
