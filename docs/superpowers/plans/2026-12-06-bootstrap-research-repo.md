# Bootstrap the Research Repo Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** A new local git repo at `/home/lestairon/projects/research` (beside the agent-pipeline main checkout) has the framework installed by `install.mjs init` from agent-pipeline `main`, holds tracks C and E of docs/research-plan.md as backlog items (prefix R, R1 to R30) imported by the spec's import prompt, and `node .claude/tools/backlog-check.mjs --check` exits 0 there.
**Architecture:** Two tasks, both acting in the research repo, not in this worktree. Task 1 creates the repo, runs `init`, and adds the minimum the checker needs (the spec copy, an empty-index `.claude/backlog.md`, a short CLAUDE.md). Task 2 writes the 30 item files by hand in the shape F7 used, regenerates the index, writes the key-to-id map doc, and checks. This worktree's branch carries only this plan; close-out records the research repo's commits as F22's evidence.
**Tech Stack:** Markdown items with YAML frontmatter; `install.mjs`, `backlog-check.mjs`, `validate-plan.mjs`; git; no cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F22 (F21 › F22)

## Owner decisions
- 2026-12-06 — ruling (planner) — scope outside the checkout: the step creates a new directory and git repo at `/home/lestairon/projects/research` and commits there (on its default branch). It spends no money, deletes nothing (the target is new; `init` runs without `--force`), and the repo has no remote, so nothing is pushed. If `/home/lestairon/projects/research` already exists when Task 1 starts, the implementer stops and reports; it does not reuse or clear it. Cost if wrong: one local directory to remove.
- 2026-12-06 — ruling (planner) — install source is the main checkout, not this worktree: `node /home/lestairon/projects/agent-pipeline/.claude/tools/install.mjs init /home/lestairon/projects/research --source /home/lestairon/projects/agent-pipeline --ref main`. Without `--source`, init would read from the worktree and the lock would name a path deleted after merge, breaking `sync`. `main` resolves at run time (51883c7 when planned); the lock records the commit. CLAUDE.md: "`main` is the pinned release".
- 2026-12-06 — ruling (planner) — hooks are not wired: init leaves `settings.json` alone and prints the hook lines; this step neither creates `.claude/settings.json` nor wires them. Done-when does not ask for it; running /step in the research repo is A5's (F13) trial, which logs every adaptation. Cost if wrong: one later small edit.
- 2026-12-06 — ruling (planner) — import prompt step 4 says to write a cross-repo dependency as `repo:key`; it is written as `repo:id` instead, translated through agent-pipeline's docs/research-plan-keys.md (A6=F14, A1=F9, B3=F25). Why: `agent-pipeline:A6` matches the xref token, and with ../agent-pipeline present the checker would fail it as `xref-unknown`, so `--check` could never be clean. They resolve (checked), so they are not flagged unchecked.
- 2026-12-06 — ruling (planner) — F7's rulings carry over: items are hand-written files (backlog-write.mjs has no create op), then `backlog-check.mjs` with no flag writes the index; a criterion has no parent (`only a step may name a parent`), so C11 (R14) is top-level at order 21, right after its umbrella, which names it with `tests: [R14]`; children's `order` is the row's position in the table (C12 is row 7, between C5 and C6; C11's row 13 is a gap).
- 2026-12-06 — ruling (planner) — track order: Track E's umbrella (R15) has order 10 and Track C's (R1) order 20, though the prompt says "in track order". Why: C6 depends on E9 and C10 on six E items; with C above E those depends point downward in the queue, which /step's premise check refuses (F7's queue ruling). Ids still follow the document (C first). Cost if wrong: swapping two order values.
- 2026-12-06 — ruling (planner) — C10 "Each its own: E4, E5, E6, E10, E12, E14" becomes one item (R13) depending on all six; its Scope says one post per project, each due when its own E step closes. Splitting it into six items is the owner's call later.
- 2026-12-06 — ruling (planner) — the E rows' "Done when" is "Study plan check, step N" verbatim; the study plan doc it points at is not in either repo and is not created here.

## Global Constraints
- Builds no Rust: no cargo. Full check, before each commit in the research repo, from `/home/lestairon/projects/research`: `node .claude/tools/backlog-check.mjs --check` must exit 0 (Task 1: with no items it may report `backlog: no items` style output; record what it prints and its exit code, and Task 1's gate is `install init` exit 0 plus `git -C /home/lestairon/projects/research status` clean after the commit). In this worktree before any commit: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-bootstrap-research-repo.md`. No `node --test` in the research repo: `tools/tests/` is excluded from the install.
- Preflight names `.claude/framework.lock.json` (install-target file; this repo is the source), `.claude/rules/prompts.md` and `.claude/rules/pure-crates.md` (agent-world rules): name them and go on. No persona or cap rise.
- Do not edit agent-pipeline's items or docs. Statuses only `planned` (steps) or `open` (criterion). Ids R1 to R30, never dotted; file names `R<n>-<slug>.md`. Every item has `spec: docs/research-plan.md`, which must exist in the research repo (`missing-path`).
- No `research:` id is written into agent-pipeline. No `--force`, no remote, no push.

## Review Focus
- The diff to judge is in `/home/lestairon/projects/research` (`git -C /home/lestairon/projects/research log -p`), not in this branch.
- Task 1: the lock's `source` is `/home/lestairon/projects/agent-pipeline` and its `commit` is main's; installed files match `.claude/framework.json`; nothing outside `.claude/` came from init; `settings.json` absent.
- Task 2: each of the 30 files matches its map row exactly (id, kind, parent, order, depends, tests, title, Done/Met when verbatim from the spec); no criterion has a parent; every local depends id sits above its dependent in the queue (queue keys: R15=10, R16..R30=10.1..10.15, R1=20, R2..R13=20.1..20.12, R14=21); cross-repo ids resolve in ../agent-pipeline; `--check` exits 0 with no findings.

## Deferred records
- F7-D1 — left — it fixes agent-pipeline's docs/research-plan-keys.md intro; this step writes only in the research repo

### Context
Spec "Where the items live": `research` (new) holds "Site, posts, video scripts, study notebooks", tracks C, E, prefix R. M6: "`init` runs, tracks C and E are imported with the prompt above, and `--check` is clean".

Import prompt (spec, verbatim):
~~~text
Read docs/research-plan.md. Import the tracks that belong to this repo (see "Where the items live") into the backlog:
1. Create one umbrella step per track for this repo, titled as the track heading, in track order.
2. For each row in those tracks, create an item with kind from the Kind column, title from the Item column, parent = its track, order = row order.
3. Put "Done when" in the body: for a criterion, as the evidence it needs; for a step, as its acceptance line.
4. Record "Depends on" as dependencies once all items exist, translating keys to ids. Write a dependency on another repo's item as repo:key and flag it unchecked.
5. Make every write through backlog-write.mjs in one batch, set only initial statuses (planned / open), then run the checker in --check mode.
6. Reply with the key-to-id map and any check findings. Change no existing items.
~~~

install.mjs facts: `init <target> [--source <dir>] [--ref <ref>] [--force]`; init refuses when `.claude/framework.lock.json` exists; `source` defaults to the script's own repo root; writes the files of `.claude/framework.json` (include `tools/`, `agents/`, `skills/`, `rules/spec-rules.md`, three hooks; exclude `tools/tests/`) and the lock `{ source, ref, commit, files }`; prints the hook lines and leaves settings.json alone.

backlog-check.mjs facts: root defaults to two levels above the script (so the installed copy acts on the research repo); check mode passes `requireGit: true` (the repo must be a git repo); write mode splices the index into `.claude/backlog.md` only when the file has the index markers (`writeIndex` → `spliceIndex(text, index)`, null when it cannot) and `indexFinding` compares it, so create `.claude/backlog.md` with this repo's marker lines (`<!-- backlog:index:begin -->` and the matching end marker copied from agent-pipeline's `.claude/backlog.md`) before the first write. Cross-repo tokens `/^([a-z][a-z0-9-]*):([A-Z]+[0-9]+)$/` resolve at `../<repo>` beside the main checkout: from `/home/lestairon/projects/research` that is `/home/lestairon/projects/agent-pipeline`, present, so they are checked.

Item shape (F7's, from agent-pipeline items):
~~~text
---
id: F22
title: "Bootstrap the research repo (M6)"
kind: step
status: planned
parent: F21
order: 6
spec: docs/research-plan.md
depends: [F3, F4]
---
## Evidence
- 2026-12-06 — from M6 in [docs/research-plan.md](docs/research-plan.md); imported by F7

## Decisions

## Scope
Done when: <spec row text>
~~~
An umbrella names its criterion with `tests: [R14]`; a criterion has `status: open`, no `parent`, Scope line `Met when: ...`. Evidence line for this import: `- 2026-12-06 — from <key> in [docs/research-plan.md](docs/research-plan.md); imported by agent-pipeline:F22`. Title values with double quotes inside are YAML-quoted with single quotes (e.g. `title: '"Set up..."'`) or escaped; check `--check` parses them.

Key-to-id map (each Done when cell is the spec row's text, verbatim):
| Key | Id | Kind | Parent | Order | Title | depends | tests | Done when (body) |
|---|---|---|---|---|---|---|---|---|
| Track C | R1 | step | — | 20 | Track C: posts and videos | — | [R14] | Done when: every child of this track is closed and R14 is judged (umbrella) |
| C0 | R2 | step | R1 | 1 | Set up the site | — | — | A personal site is live, posts are published from Markdown in this repo, and the site is linked from your GitHub profile |
| C1 | R3 | step | R1 | 2 | "Stop giving your coding agents memory. Give them files that can fail a check." | [R2] | — | Published. Built around the table of each memory problem and its structural answer, written in plain words |
| C2 | R4 | step | R1 | 3 | "Resuming an AI agent can cost more than starting a fresh one" | [R2] | — | Published. Covers the five-minute cache expiry, that returning after a break was the largest single cost, and that re-reading files was only about 10% |
| C3 | R5 | step | R1 | 4 | "My AI workflow 'improvements' were coin flips" | [R2] | — | Published. One run gave a false verdict 26 to 70% of the time, about five runs are needed, and the post shows how to measure properly |
| C4 | R6 | step | R1 | 5 | "The AI reviewer's model decided what counted as a bug" | [agent-pipeline:F14] | — | Published, with the blind re-labelling results |
| C5 | R7 | step | R1 | 6 | "I told my AI planner '5 to 10 tasks'. Every plan had 5 to 10 tasks." | [R2] | — | Published. Plans of the same task count ranged from 265 to 2,471 lines; the post explains the fix |
| C12 | R8 | step | R1 | 7 | "One ignored review note cost 2.2 million tokens" | [R2] | — | Published. Tells the story of the finding that was found but not acted on, and the fixed-form returns that close the gap |
| C6 | R9 | step | R1 | 8 | "My coding pipeline accidentally copies a theory of the brain" | [R3, R24] | — | Published. Introduces predictive coding for developers, then maps the pipeline onto it |
| C7 | R10 | step | R1 | 9 | "Is my agent pipeline better than plain Claude Code? I measured it." | [agent-pipeline:F9] | — | Published whatever the verdict, including "can't tell" |
| C8 | R11 | step | R1 | 10 | Shorts from C2, C3, C5 and C12 | [R4, R5, R7, R8] | — | Four shorts of 30 to 60 seconds, each showing its number in the first two seconds and linking its post |
| C9 | R12 | step | R1 | 11 | "Watch five AI agents take one feature from idea to merge" | [agent-pipeline:F25, R3] | — | A 10 to 20 minute walkthrough on the toy repo |
| C10 | R13 | step | R1 | 12 | Study post after each project | [R19, R20, R21, R25, R27, R29] | — | One post per study project, from the Track E step that completes it |
| C11 | R14 | criterion | — | 21 | A steady publishing rhythm | [R2] | — | Met when: At least two posts a month for three months in a row |
| Track E | R15 | step | — | 10 | Track E: the study steps | — | — | Done when: every child of this track is closed (umbrella) |
| E1 | R16 | step | R15 | 1 | Matrices as transformations | — | — | Study plan check, step 1 |
| E2 | R17 | step | R15 | 2 | Gradients and the chain rule | [R16] | — | Study plan check, step 2 |
| E3 | R18 | step | R15 | 3 | Probability and Bayes | [R17] | — | Study plan check, step 3 |
| E4 | R19 | step | R15 | 4 | Entropy and coding (project 1) | [R18] | — | Study plan check, step 4 |
| E5 | R20 | step | R15 | 5 | Backpropagation (project 3) | [R17] | — | Study plan check, step 5 |
| E6 | R21 | step | R15 | 6 | Language models as compressors (project 2) | [R19, R20] | — | Study plan check, step 6 |
| E7 | R22 | step | R15 | 7 | Inference with one variable | [R18, R21] | — | Study plan check, step 7 |
| E8 | R23 | step | R15 | 8 | Learning the model | [R22] | — | Study plan check, step 8 |
| E9 | R24 | step | R15 | 9 | Prediction and error units | [R23] | — | Study plan check, step 9 |
| E10 | R25 | step | R15 | 10 | A hierarchy on real images (project 4) | [R24] | — | Study plan check, step 10 |
| E11 | R26 | step | R15 | 11 | The field map | [R25] | — | Study plan check, step 11 |
| E12 | R27 | step | R15 | 12 | Predictive coding vs backprop (project 5) | [R26] | — | Study plan check, step 12 |
| E13 | R28 | step | R15 | 13 | Design an experiment | [R27] | — | Study plan check, step 13 |
| E14 | R29 | step | R15 | 14 | Run it and report (project 6) | [R28] | — | Study plan check, step 14 |
| E15 | R30 | step | R15 | 15 | Join the conversation | [R29] | — | Study plan check, step 15 |

Agent-pipeline ids used (from docs/research-plan-keys.md): A1 = F9, A6 = F14, B3 = F25.

### Task 1: Create the research repo and install the framework

**Files:**
- Create: `/home/lestairon/projects/research/` (git repo), `/home/lestairon/projects/research/.claude/` (by `init`), `/home/lestairon/projects/research/.claude/framework.lock.json` (by `init`), `/home/lestairon/projects/research/.claude/backlog.md`, `/home/lestairon/projects/research/docs/research-plan.md` (copy of agent-pipeline's), `/home/lestairon/projects/research/CLAUDE.md`
- Test: `node .claude/tools/backlog-check.mjs --check` in `/home/lestairon/projects/research`

**Interfaces:**
- Consumes: agent-pipeline `main`, `.claude/tools/install.mjs`
- Produces: a git repo with the pinned framework and an empty backlog index for Task 2

- [ ] **Step 1: Stop if `/home/lestairon/projects/research` exists.** Otherwise `mkdir /home/lestairon/projects/research && git -C /home/lestairon/projects/research init`.
- [ ] **Step 2: Install.** `node /home/lestairon/projects/agent-pipeline/.claude/tools/install.mjs init /home/lestairon/projects/research --source /home/lestairon/projects/agent-pipeline --ref main`; exit 0; keep the printed hook lines for the report.
- [ ] **Step 3: Add the base files.** Copy agent-pipeline's `docs/research-plan.md` unchanged; write `.claude/backlog.md` as `# Backlog`, a blank line, then the index begin and end marker lines copied from agent-pipeline's `.claude/backlog.md` with nothing between them; write a short CLAUDE.md: what the repo holds (tracks C and E, prefix R), the check command, that the framework is installed from agent-pipeline by `install.mjs` (sync with `node .claude/tools/install.mjs sync .`), hooks not wired yet, no remote, and that the backlog wins over docs/research-plan.md.
- [ ] **Step 4: Run the check.** `node .claude/tools/backlog-check.mjs --check`; record output and exit code (no items yet).
- [ ] **Step 5: Commit** in `/home/lestairon/projects/research`: `git add -A && git commit -m "Bootstrap: framework installed from agent-pipeline main; spec copy; empty backlog"` with the attribution trailer.

### Task 2: Import tracks C and E

**Files:**
- Create: `/home/lestairon/projects/research/.claude/backlog/items/R1-*.md` … `R30-*.md` (30 files), `/home/lestairon/projects/research/docs/research-plan-keys.md`
- Modify: `/home/lestairon/projects/research/.claude/backlog.md` (index region, by `backlog-check.mjs`)
- Test: `node .claude/tools/backlog-check.mjs --check` in `/home/lestairon/projects/research`

**Interfaces:**
- Consumes: Task 1's repo; the key-to-id map in Context
- Produces: R1 to R30; the key-to-id map doc

- [ ] **Step 1: Write the 30 item files** exactly per the map: frontmatter id, title, kind, status (`planned`; R14 `open`), parent (none for R1, R14, R15), order, `spec: docs/research-plan.md`, depends (inline list, omitted when —), tests (R1 only); body Evidence, empty Decisions, Scope with `Done when:` or `Met when:` and the row text. R13's Scope adds: one post per project, each due when its own E step closes. R1's Scope names R14 as its criterion, top-level beside it.
- [ ] **Step 2: Write the index.** `node .claude/tools/backlog-check.mjs` (no flag), then `node .claude/tools/backlog-check.mjs --check` exits 0; fix any finding in the item files, never by changing the map.
- [ ] **Step 3: Write `docs/research-plan-keys.md`**: intro (the backlog wins on any conflict; tracks A, B, D live in agent-pipeline; R14 is a top-level criterion; Track E is ordered above Track C), then `| Key | Id | Note |` with every key C0–C12, E1–E15 and both track umbrellas, plus the three agent-pipeline ids used.
- [ ] **Step 4: Run the full check** again (`--check` exit 0).
- [ ] **Step 5: Commit** in `/home/lestairon/projects/research`: `git add -A && git commit -m "Import tracks C and E as R1 to R30 (agent-pipeline:F22)"` with the attribution trailer; report the key-to-id map and check output.
