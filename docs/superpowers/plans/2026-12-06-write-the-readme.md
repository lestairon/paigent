# Write the README Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** A top-level `README.md` that states the thesis, the seven principles, what is specific to Claude Code, the known limits, and the licence, and links `docs/quickstart.md` and `examples/toy/` instead of repeating them; plus a `LICENSE` file under the licence the owner picks.
**Architecture:** Two new files at the repo root, `README.md` and `LICENSE`, and one new test, `.claude/tools/tests/readme.test.mjs`, that checks the README has its five sections, that every relative link in it resolves, that it names no project-specific term (the deny pattern of `shipped-generic.test.mjs`), and that the licence it names matches `LICENSE`. Neither root file is in `.claude/framework.json`, so the shipped set does not change.
**Tech Stack:** Markdown; Node ESM, `node:test`.
**Spec:** docs/research-plan.md
**Backlog item:** F26 (F21 › F26)

## Owner decisions
- 2026-12-06 — owner decided MIT (GPLv3 and Apache-2.0 were weighed and not chosen). Was: OPEN — the licence: MIT or Apache-2.0 (the spec's B4 row: "The licence is your decision (MIT or Apache-2.0)"). The planner does not choose. Task 2 cannot start until the owner answers; Task 1 writes the licence section from the same answer.
- 2026-12-06 — owner approved the draft list of seven principles below (answered "Looks good!"). Was: OPEN — the seven principles. No file in this repo or in agent-world lists them: the only mention is the B4 row itself (grep for "seven principles" and "## Principles" in both repos' Markdown finds only that row). The owner gives the list, or approves this draft, which the planner drew from CLAUDE.md and the spec: (1) the repo is the memory: state lives in checked files, not in an agent's context; (2) every claim is a file that can fail a check (backlog-check, validate-plan); (3) plan, build and review are separate agents with fixed-form returns; (4) agents get forwarded excerpts instead of re-reading; (5) pinned self: a change in progress never runs the pipeline it changes; (6) guarded scope gets mutation testing (the saboteur) and one lane at a time; (7) measure one pipeline change per step, and never claim more than the data shows. Cost if wrong: Task 1's principles section is rewritten.
- 2026-12-06 — ruling (planner) — the README links `docs/quickstart.md` and `examples/toy/` and copies none of the quickstart's commands (F25's ruling: F26 links or embeds and does not rewrite its commands). Why: `toy-example.test.mjs` checks the quickstart's shell block; a second copy would drift unchecked.
- 2026-12-06 — ruling (planner) — README.md is not added to `.claude/framework.json` (installs copy only `.claude/`), so `shipped-generic.test.mjs` does not scan it; the new test applies the same deny pattern to it instead.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-write-the-readme.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- No change to `.claude/framework.json`, to any shipped file, to `docs/quickstart.md`, `examples/toy/`, `CLAUDE.md` or existing tests.
- The README follows the spec's writing rules for strangers: no private vocabulary before it is defined (rung, lane, saboteur, ledger are defined at first use or not used); never claim more than the data shows; no numbers from studies that the repo does not cite.
- The README names no project-specific term: nothing matching `/\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//` (the deny pattern in `shipped-generic.test.mjs`), and does not name agent-world.

## Review Focus
- Each of the five Done-when parts is present and says something a stranger can check: thesis, seven principles (as the owner answered), Claude Code specifics, known limits, licence.
- The Claude Code section is accurate against the repo: hooks (`guard-write-scope.sh`, `read-log.sh`, `session-digest.sh`) wired in `settings.json` by the project, agents and the `/step` skill, the superpowers plugin and the codebase-memory MCP server as prerequisites (from `docs/quickstart.md`).
- Known limits are honest: local only, no remote; `main` is the pinned release until a real pinned install; the `/step` half of the quickstart needs a live session and is not checked by `node --test`; preflight still requires `guarded-scope.md` though it is called optional (F25-D1).
- No quickstart command is duplicated.

## Deferred records
- F23-D1 — left — deferred-backfill core-path cleanup; this step only adds readme.test.mjs in `.claude/tools/tests/` and meets it by directory alone
- F24-D2 — left — an unused import in shipped-generic.test.mjs; this step only adds a new test file in `.claude/tools/tests/`
- F34-D2 — left — a dead variable in study-refs.test.mjs; this step only adds a new test file in `.claude/tools/tests/`

### Context
Spec, docs/research-plan.md, Track B, Release (B):
~~~text
| B3 | step | Toy example repo and a 5-minute quickstart | A small sample project where one item goes from planned to merged using the README alone | B2 |
| B4 | step | Write the README | The thesis, the seven principles, what is specific to Claude Code, the known limits, and a licence. The licence is your decision (MIT or Apache-2.0) | B3 |
| B5 | criterion | A stranger can run the quickstart | One outside person, or a fresh session given only the README, completes B3's quickstart; the friction points are logged | B4 |
~~~
Track B intro: "Release the framework so that a stranger can run it, with the project it grew out of left behind." Migration: "the framework is developed using a pinned, installed release of itself, the way a compiler builds its next version with its current one. A change in progress never runs the pipeline that is changing it."

Track C writing rules (apply to the README too): "Stranger test: someone who uses any coding agent (Claude Code, Cursor, Copilot) would click it, with no knowledge of your pipeline." "No private vocabulary before the payoff. Rung, lane, saboteur and ledger appear only after they are defined, or not at all." "Never claim more than the data shows." Thesis post C1: "Stop giving your coding agents memory. Give them files that can fail a check." — "Built around the table of each memory problem and its structural answer".

Repo CLAUDE.md (facts the README may state): backlog in `.claude/backlog/`, check `node .claude/tools/backlog-check.mjs --check`; cross-repo refs `repo:id`; core in `.claude/core/`, adapter is hooks, agents, skills and `.claude/tools/`; "Pinned self: hooks run from this main checkout, and steps change files in worktrees, so a change in progress never runs the pipeline it changes. Until F3 gives a real pinned install, `main` is the pinned release."; install `node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]` and `sync`, which "never touches the backlog, `settings.json` or anything outside `.claude/`: wiring the hooks in `settings.json` is the project's to do"; "Try it: `examples/toy/` is a sample project and `docs/quickstart.md` takes it from a copy to one item merged with `/step`"; "Guarded scope, the paths that get the saboteur and the one-lane-at-a-time rule, comes from an optional `.claude/rules/guarded-scope.md`; none when absent."

`.claude/framework.json` include: `tools/`, `core/`, `agents/`, `skills/`, `rules/spec-rules.md`, `hooks/guard-write-scope.sh`, `hooks/read-log.sh`, `hooks/session-digest.sh`; exclude `tools/tests/`, `core/tests/`. README.md is not in it.

`docs/quickstart.md` prerequisites: Node.js (built on v24, built-ins only), git with user.name/email, Claude Code signed in, the superpowers plugin (`/step` runs its subagent-driven-development scripts), the codebase-memory MCP server (`/step` stops when the project is not indexed), a checkout of this repository.

Open record F25-D1 (a known limit to state, not to fix): "installed preflight requires .claude/rules/guarded-scope.md with a non-empty paths list and the docs/superpowers/plans, docs/superpowers/specs and .claude/tools/tests dirs, though CLAUDE.md calls guarded scope optional".

`shipped-generic.test.mjs` deny pattern: `const DENY = /\bcargo\b|wasm32|\bRust\b|pure-crates|prompts\.md|\bSpark\b|world-core|economy|paid[- ]run|crates\//;`

No LICENSE or README.md exists at the repo root today.

### Task 1: README and its check
**Files:**
- Create: `README.md`
- Create: `.claude/tools/tests/readme.test.mjs`
- Test: `.claude/tools/tests/readme.test.mjs`

**Interfaces:**
- Consumes: the owner's answers to the two OPEN decisions; `docs/quickstart.md`, `examples/toy/`.
- Produces: `README.md` with headings `## Thesis`, `## Principles`, `## What is specific to Claude Code`, `## Known limits`, `## Licence`, and a "Try it" link to `docs/quickstart.md`.

- [ ] **Step 1: Write the failing test** `readme.test.mjs`: README.md exists at the repo root; it has the five headings above; `## Principles` holds exactly seven numbered items; every relative Markdown link target exists; no line matches the deny pattern or `agent-world`; the licence named under `## Licence` equals the one named in the first line of `LICENSE` (skipped while `LICENSE` is absent, so Task 1 can land first).
- [ ] **Step 2: Run it**, `node --test .claude/tools/tests/readme.test.mjs`, and see it fail (no README).
- [ ] **Step 3: Write README.md**: a one-paragraph thesis; the seven principles as the owner answered; the Claude Code section (hooks, agents, `/step` skill, settings wiring, plugin and MCP prerequisites, which parts are core and portable); known limits; licence; links to `docs/quickstart.md`, `examples/toy/` and the install command in CLAUDE.md's form.
- [ ] **Step 4: Run the full check** from Global Constraints; it exits 0.
- [ ] **Step 5: Commit** — `F26: README with thesis, principles, Claude Code specifics, limits`.

### Task 2: LICENSE file
**Files:**
- Create: `LICENSE`
- Test: `.claude/tools/tests/readme.test.mjs`

**Apart:** the licence text is the owner's choice and a separate review (verbatim standard text, holder and year), not README prose.

**Interfaces:**
- Consumes: the owner's licence answer.
- Produces: `LICENSE` with the standard full text of MIT or Apache-2.0 as chosen, holder and year 2026.

- [ ] **Step 1: Write LICENSE** with the unmodified standard text of the chosen licence.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/readme.test.mjs`; the licence-match test now runs and passes.
- [ ] **Step 3: Run the full check** from Global Constraints; it exits 0.
- [ ] **Step 4: Commit** — `F26: LICENSE (<chosen licence>)`.
