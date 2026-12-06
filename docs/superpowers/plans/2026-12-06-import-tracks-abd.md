# Import Tracks A, B and D Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** Tracks A, B and D of docs/research-plan.md become items in this backlog (one umbrella per track, one item per row, prefix F), the M rows map to the items that already exist (M2=F2, M3=F3, M5=F4, M7=F5), `backlog-check --check` exits 0, and the key-to-id map is a committed doc.
**Architecture:** Records only. New item files under `.claude/backlog/items/` written by hand in the shape of F1, F2 and F5, then `node .claude/tools/backlog-check.mjs` (write mode) regenerates the index in `.claude/backlog.md`. A new doc `docs/research-plan-keys.md` holds the key-to-id map. No tool code changes.
**Tech Stack:** Markdown item files with YAML frontmatter; `backlog-check.mjs`, `validate-plan.mjs`; no cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F7

## Owner decisions
- 2026-12-06 — owner — M2=F2, M3=F3, M5=F4, M7=F5 map to the existing items; M1 (agent-world:S91, closed) and M4 (agent-world:S92) are agent-world's and get no item here; only M6 is new from the M rows. Existing items are not edited.
- 2026-12-06 — ruling (planner) — items are created as hand-written files, not through backlog-write.mjs: that tool has no op that creates an item (the step skill writes new child items by hand), so import prompt step 5 cannot be followed literally. After the files exist, `backlog-check.mjs` with no flag rewrites the index, then `--check` must exit 0. Why: the only creation path the pipeline has. Cost if wrong: low, records only; a later create op can re-express nothing, the files are the same.
- 2026-12-06 — ruling (planner) — criteria have no parent: `backlog-rules.mjs` says "only a step may name a parent". So A1, B5 and D4 are top-level criteria, each ordered right after its track's umbrella (B5=51, A1=61, D4=71), and the umbrella names it with `tests: [<id>]` (the agent-world form, e.g. `tests: [K3, K4]`). Children keep `order` = row position in the track's table(s), so the criterion's row leaves a gap (Track A children start at 2; Track B children are M6=6, B1=8 … B6=13 counting M1..M7 then B1..B6; Track D: D1=1, D2=2, D3=3). Why: the importer's "order = row position" kept exactly, and the checker's parent rule obeyed. Cost if wrong: renumbering orders, records only.
- 2026-12-06 — ruling (orchestrator) — top-level orders: Track B umbrella 50 (B5 = 51), Track A 60 (A1 = 61), Track D 70 (D4 = 71), after F1=10, F5=20, F6=30, F7=40. Why: /step's premise check refuses an item while any step above it in the queue is not closed, and A5 (F13) depends on M6 (F22); with A above B the queue and that depends contradicted each other. It also matches the owner's next steps (M6, then B1). Cost if wrong: swapping order values on a few items; orders are cheap to change. Ids are unchanged (F8 = Track A umbrella, F21 = Track B umbrella).
- 2026-12-06 — ruling (planner) — B6 (F28) is a top-level step at order 52, with no parent, not a child of F21. Why: it depends on the criterion B5 (F27, order 51); as child 50.13 it would sit above F27 in the queue, a depends pointing downward. A criterion cannot be a child (bad-parent), so the step moves instead. F21's Scope names F28 as the track's last step beside it. Cost if wrong: records only; re-parenting one item.
- 2026-12-06 — ruling (planner) — the queue rule: every local `depends:` id of a new item sits above its dependent in the queue (smaller queue key, the chain of orders from the root) or is closed; cross-repo ids are exempt. Checked by hand for all 26 items against the map: the only downward one was F28 → F27, fixed above. F1 stays the closed umbrella of the M rows already done here (F2, F3, F4); the new Track B umbrella F21 holds M6 and B1..B6, because a new child under a closed umbrella would contradict its close ("closed with its last child"). F5 (M7) stays top-level and unchanged; F21 does not claim it in `tests`.
- 2026-12-06 — ruling (planner) — cross-repo dependencies: B1 depends on M4, written `depends: [agent-world:S92]` (verified: S92 "Run on the pinned framework install (M4)" exists in ../agent-world/.claude/backlog/items/). No `research:R…` reference is written anywhere (the research repo does not exist and its ids are not assigned): B6's dependency on C1 and D3's readers from E15 go in the item's `## Scope` prose.
- 2026-12-06 — gap (planner) — `/step` does not yet treat `depends` as blocking (the spec's column says it should, "so /step's premise check treats it as blocking"). This step records `depends` but builds no enforcement; the owner decides whether that becomes an item.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-import-tracks-abd.md && node --test '.claude/tools/tests/*.test.mjs'`. An `xref-unchecked` warning is allowed; any error is not.
- Preflight names `.claude/rules/prompts.md`, `.claude/rules/pure-crates.md` (agent-world rules) and `.claude/framework.lock.json` (install-target file): name them and go on. No persona or cap rise.
- Work only in `/home/lestairon/projects/agent-pipeline/.worktrees/F7-import-tracks-abd`. Raw grep/find in Bash are gated: use the fff tools or Read.
- Do not edit F1 to F7. Statuses only `planned` (steps) or `open` (criteria). Ids F8 to F33, never dotted. File names `F<n>-<slug>.md`.
- Every `agent-world:S<n>` written must exist in ../agent-world/.claude/backlog/items/ (S91, S92 verified). No `research:` reference.

## Review Focus
- Task 1: every local depends id sits above its dependent in the queue or is closed (queue keys: F21=50, F22..F26=50.6..50.11, F27=51, F28=52, F8=60, F10..F20=60.2..60.12, F9=61, F29=70, F30..F32=70.1..70.3, F33=71); each of the 26 files matches the map row exactly (id, kind, parent, order, depends, tests, title); each Done when is the spec row's text, unparaphrased in meaning; no criterion has a parent; no new item is under F1; no existing item changed (git diff shows only new files plus the index region); `--check` exits 0.
- Task 2: the map doc lists every key of tracks A, B and D, including M1..M7, and agrees with the files.

## Deferred records
- none

### Context
Item shapes to copy (from this repo):
~~~text
---
id: F2
title: "The core tests pass without agent-world data (M2)"
kind: step
status: closed
parent: F1
order: 1
spec: docs/research-plan.md
...
---
## Evidence
- 2026-12-06 — from track M of the research plan ...

## Decisions

## Scope
Done when: ...
~~~
Criterion F5: `kind: criterion`, `status: open`, `order: 20`, no parent, Scope line `Met when: ...`.

Checker facts (`.claude/tools/lib/backlog-rules.mjs`, `backlog-parse.mjs`, `backlog-order.mjs`):
- statuses: step planned|in-progress|built|closed; criterion open|met|failed.
- `only a step may name a parent; <id> is a <kind>` (bad-parent); parent must be a step.
- `tests` and `depends` must be inline lists (`[F2, agent-world:S90]`); `tests names <k>, which is not a criterion item`; bare depends id must be an item (`unknown-dependency`); sibling repo present without the id → `xref-unknown`.
- duplicate top-level orders and duplicate sibling orders are errors.
- `spec:`, `plan:` and evidence links must exist (`missing-path`).
- `backlog-check.mjs` with no flag rewrites the index region of `.claude/backlog.md`, then reports as `--check`.

Spec: "Where the items live": agent-pipeline holds tracks A, B (with M), D, prefix F; research holds C, E, prefix R. Import prompt: one umbrella per track titled as the track heading, kind from Kind, title from Item, parent = track, order = row order, Done when in the body (criterion: as evidence it needs; step: acceptance line), depends translated to ids, initial statuses only, reply with key-to-id map. The full rows of tracks A, B (M and B tables) and D are in docs/research-plan.md; the Done when text of each row is copied from there verbatim.

Key-to-id map (the import; each Done when cell is the spec row's text, verbatim):
| Key | Id | Kind | Parent | Order | Title | depends | tests | Done when (body) |
|---|---|---|---|---|---|---|---|---|
| Track A | F8 | step | — | 60 | Track A: prove the pipeline's thesis | — | [F9] | Done when: every child of this track is closed and F9 is judged (umbrella) |
| A1 | F9 | criterion | — | 61 | The pipeline beats a plain baseline on cost and quality | [F11] | — | Met when: a verdict of better, worse or can't tell, with numbers, from A3 (F11) |
| A2 | F10 | step | F8 | 2 | Define the baseline protocol | — | — | A spec names the baseline (one plain Claude Code session with subagents), the matched task set, the metrics (tokens, cost, wall-clock, review-clean rate, defects found after merge) and the analysis |
| A3 | F11 | step | F8 | 3 | Run the baseline on at least 5 matched tasks | [F10] | — | Both arms recorded with the pipeline's own measures. At least 5, because your study found one step can't be read |
| A4 | F12 | step | F8 | 4 | Measure "status within the first minute" | — | — | Time and tokens to the first correct status statement in a fresh session, with and without the digest hook, across several sessions |
| A5 | F13 | step | F8 | 5 | Trial on a second, different repo | [F22] | — | The pipeline closes several items in the research repo, which is not Rust, with every adaptation logged |
| A6 | F14 | step | F8 | 6 | Self-grading audit | — | — | A sample of fault labels re-labelled blind by a different reviewer model and by you; agreement reported, plus what the 13 of 13 reviewer-model finding means for fault-class statistics |
| A7 | F15 | step | F8 | 7 | Move /step control flow into code | — | — | A state-machine script drives the stages and /step only calls it. The instruction lines removed are counted, and step outcomes are no worse over the following steps |
| A8 | F16 | step | F8 | 8 | Check summary fidelity | — | — | Sampled five-line returns compared with their diffs and reviews, plus a planted-fact test across siblings; error rate reported |
| A9 | F17 | step | F8 | 9 | Measure time spent waiting on the owner | — | — | Wall-clock time blocked on your decisions, per step, from the ledger |
| A10 | F18 | step | F8 | 10 | Ablation: no saboteur | [F11] | — | Steps run without mutation testing; change in defects found after merge and in cost |
| A11 | F19 | step | F8 | 11 | Ablation: no forwarded excerpts | [F11] | — | Steps run with agents allowed to re-read files; change in cost and fix rounds |
| A12 | F20 | step | F8 | 12 | Upgrade the brief | [F12, F17] | — | A glossary, one worked example following a single task from plan to merge, and absolute cost per step (tokens, dollars, minutes) |
| Track B | F21 | step | — | 50 | Track B: open-source release | — | [F27] | Done when: every child is closed, F28 (B6, top-level) is closed and F27 is judged (umbrella) |
| M1 | — | — | — | — | (agent-world:S91, closed; not an item here) | — | — | — |
| M2 | F2 | existing | F1 | — | unchanged | — | — | — |
| M3 | F3 | existing | F1 | — | unchanged | — | — | — |
| M4 | — | — | — | — | (agent-world:S92; not an item here) | — | — | — |
| M5 | F4 | existing | F1 | — | unchanged | — | — | — |
| M6 | F22 | step | F21 | 6 | Bootstrap the research repo (M6) | [F3, F4] | — | `init` runs, tracks C and E are imported with the prompt above, and `--check` is clean |
| M7 | F5 | existing | — | — | unchanged | — | — | — |
| B1 | F23 | step | F21 | 8 | Split the core from the Claude Code adapter | [agent-world:S92] | — | The core (unit schema, backlog checker and writer, validators) and the adapter (hooks, agent definitions, the /step skill) sit in separate folders, and the core's tests pass alone |
| B2 | F24 | step | F21 | 9 | Remove project-specific parts | [F23] | — | No Rust or economy-ledger rules remain in the core. A secrets scan of the history is clean |
| B3 | F25 | step | F21 | 10 | Toy example repo and a 5-minute quickstart | [F24] | — | A small sample project where one item goes from planned to merged using the README alone |
| B4 | F26 | step | F21 | 11 | Write the README | [F25] | — | The thesis, the seven principles, what is specific to Claude Code, the known limits, and a licence. The licence is your decision (MIT or Apache-2.0) |
| B5 | F27 | criterion | — | 51 | A stranger can run the quickstart | [F26] | — | Met when: One outside person, or a fresh session given only the README, completes B3's quickstart; the friction points are logged |
| B6 | F28 | step | — | 52 | Publish and announce | [F27] | — | The repo is public, pinned on your GitHub profile, and linked from the thesis post (C1); Scope also says it waits on the thesis post C1 in the research repo |
| Track D | F29 | step | — | 70 | Track D: research write-up | — | [F33] | Done when: every child is closed and F33 is judged (umbrella) |
| D1 | F30 | step | F29 | 1 | Pick a venue | — | — | A shortlist of workshops on LLM agents or AI for software engineering, with deadlines, plus arXiv as the fallback; the choice is yours |
| D2 | F31 | step | F29 | 2 | Draft the report | [F11, F14, F18, F19] | — | Covers the thesis, design, baseline (A3), ablations (A10, A11), self-grading audit (A6) and the measurement method, with limits stated |
| D3 | F32 | step | F29 | 3 | Outside review | [F31] | — | At least two readers from the communities in Track E step 15 have commented, and each comment is resolved or answered; Scope names the readers from track E step 15 (research repo) |
| D4 | F33 | criterion | — | 71 | The report is public | [F32, F30] | — | Met when: Submitted to the chosen venue or posted to arXiv, and linked from the repo and the site |

### Task 1: Write the track A, B and D items and regenerate the index
**Files:**
- Create (26 files):
  - `.claude/backlog/items/F8-track-a-prove-the-pipeline.md`
  - `.claude/backlog/items/F9-the-pipeline-beats-a-plain.md`
  - `.claude/backlog/items/F10-define-the-baseline-protocol.md`
  - `.claude/backlog/items/F11-run-the-baseline-on-at.md`
  - `.claude/backlog/items/F12-measure-status-within-the-first.md`
  - `.claude/backlog/items/F13-trial-on-a-second-different.md`
  - `.claude/backlog/items/F14-self-grading-audit.md`
  - `.claude/backlog/items/F15-move-step-control-flow-into.md`
  - `.claude/backlog/items/F16-check-summary-fidelity.md`
  - `.claude/backlog/items/F17-measure-time-spent-waiting-on.md`
  - `.claude/backlog/items/F18-ablation-no-saboteur.md`
  - `.claude/backlog/items/F19-ablation-no-forwarded-excerpts.md`
  - `.claude/backlog/items/F20-upgrade-the-brief.md`
  - `.claude/backlog/items/F21-track-b-open-source-release.md`
  - `.claude/backlog/items/F22-bootstrap-the-research-repo-m6.md`
  - `.claude/backlog/items/F23-split-the-core-from-the.md`
  - `.claude/backlog/items/F24-remove-project-specific-parts.md`
  - `.claude/backlog/items/F25-toy-example-repo-and-a.md`
  - `.claude/backlog/items/F26-write-the-readme.md`
  - `.claude/backlog/items/F27-a-stranger-can-run-the.md`
  - `.claude/backlog/items/F28-publish-and-announce.md`
  - `.claude/backlog/items/F29-track-d-research-write-up.md`
  - `.claude/backlog/items/F30-pick-a-venue.md`
  - `.claude/backlog/items/F31-draft-the-report.md`
  - `.claude/backlog/items/F32-outside-review.md`
  - `.claude/backlog/items/F33-the-report-is-public.md`
- Modify: `.claude/backlog.md` (index region, by backlog-check write mode only)
- Test: `node .claude/tools/backlog-check.mjs --check`

**Interfaces:**
- Consumes: the map above; docs/research-plan.md row text.
- Produces: items F8..F33.

- [ ] **Step 1: Write each item** — frontmatter `id`, `title` (quoted), `kind`, `status` (`planned` or `open`), `parent` (children only), `order`, `spec: docs/research-plan.md`, `depends`/`tests` only where the map has them. Body: `## Evidence` with `- 2026-12-06 — from <key> in [docs/research-plan.md](docs/research-plan.md); imported by F7` (umbrella: `from track <X>`), empty `## Decisions`, `## Scope` with `Done when: <row text>` (step) or `Met when: <row text>` (criterion). Scope prose additions: F22 says tracks C and E are imported there with the spec's prompt; F28 says it also waits on the thesis post C1 in the research repo (not a checked reference until that repo has ids); F32 says the readers come from track E step 15 in the research repo; F11, F18 and F19 note the spec says agent-world runs these measurements as its own steps; F12's title line is written `title: "Measure "status within the first minute""` (the parser strips only the outer quotes); F21 notes M2, M3, M5 and M7 are F2, F3, F4, F5 under/beside F1 and M1, M4 are agent-world:S91, agent-world:S92.
- [ ] **Step 2: Check the queue against depends** — for each new item, compute its queue key from the map and confirm every local `depends:` id has a smaller key or is closed (F3, F4); `agent-world:` ids are exempt. Expected: none downward (F28 at 52 depends on F27 at 51). Any downward one stops the task and goes back to the planner.
- [ ] **Step 3: Regenerate the index** — `node .claude/tools/backlog-check.mjs` (no flag); confirm the diff of `.claude/backlog.md` is only new rows.
- [ ] **Step 4: Check** — run the full check; fix any finding in the new files only.
- [ ] **Step 5: Commit** — `git add .claude/backlog .claude/backlog.md && git commit -m "F7: import tracks A, B and D as F8 to F33"`.

### Task 2: Commit the key-to-id map as a doc
**Files:**
- Create: `docs/research-plan-keys.md`
- Test: `node .claude/tools/backlog-check.mjs --check`

**Apart:** the map is a reporting doc the orchestrator reads, judged against the items once they exist; a reviewer can reject its form while the items stand.

**Interfaces:**
- Consumes: items F8..F33 from Task 1.
- Produces: `docs/research-plan-keys.md`, a table `| Key | Id | Note |` covering every key of tracks A, B (M1..M7, B1..B6) and D plus the three umbrellas, with a line that the backlog wins on any conflict and that C and E belong to the research repo.

- [ ] **Step 1: Write the doc** from the map above (M1 → agent-world:S91, M4 → agent-world:S92, M2/M3/M5/M7 → F2/F3/F4/F5).
- [ ] **Step 2: Check** each id in the doc against the item files; run the full check.
- [ ] **Step 3: Commit** — `git add docs/research-plan-keys.md && git commit -m "F7: key-to-id map for the imported tracks"`.
