# Preflight Checks Shipped Agents Only Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** `preflight.mjs` checks only the agents the framework ships, named by the install lock `.claude/framework.lock.json` when present, else by the manifest `.claude/framework.json`, so a project's own agents in `.claude/agents` are not checked and cannot fail the configuration gate; a shipped agent that is missing is a finding.
**Architecture:** A new pure module `.claude/tools/lib/preflight-agents.mjs` exports `shippedAgents({ lock, manifest, agentFiles })` returning `{ check: string[], missing: string[] }` (repo-relative paths). `preflight.mjs` reads the lock and manifest from `--root`, lists `.claude/agents/*.md`, and passes only `check` to `loadFiles`; each `missing` path becomes a `missing-agent` finding line. With neither lock nor manifest, every agent file is checked (today's behaviour). A second test installs the framework from this worktree's HEAD into a temp copy of `examples/toy/` that has an extra project agent.
**Tech Stack:** Node ESM, `node:test`.
**Spec:** docs/research-plan.md
**Backlog item:** F35

## Owner decisions
- 2026-12-06 — ruling (planner) — source of the shipped list: the lock's `files` when `.claude/framework.lock.json` exists (an installed project), else the manifest's `include`/`exclude` (prefixes relative to `.claude/`, same meaning as `frameworkFiles` in `lib/install.mjs`) matched against the working tree's agent files (this repo, which has no lock); with neither, all agents. Why: an installed project's `.claude/framework.json` is protected from install and normally absent, while this repo has no lock. Cost if wrong: one branch in `shippedAgents`.
- 2026-12-06 — ruling (planner) — only agents change. Skills and rules a project adds are still all checked; the item's Done when names agents only. The CLAUDE.md missing-path false positives on this repo (`.claude/tools/{backlog-check,backlog-write,validate-plan}.mjs`, a brace glob `candidatePaths` does not skip; `.claude/framework.lock.json`, absent in the source repo) are a missing-path rule matter, not agent selection: left for a new item. Cost if wrong: a follow-up item edits `lib/preflight-rules.mjs`.
- 2026-12-06 — ruled by the orchestrator: no backlog item is opened inside this step; the missing-path false positives and the guarded-scope requirement (F25-D1) go to the owner in the step's report, who decides whether to add an item. Not an OPEN entry any more.

## Global Constraints
- Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-preflight-checks-shipped-agents-only.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`.
- No type casts, no new dependencies; `preflight.mjs` stays read-only (never writes).
- No change to `lib/preflight-rules.mjs`, `lib/install.mjs`, `install.mjs`, `.claude/framework.json`, `examples/toy/` or any existing test's assertions; existing `preflight.test.mjs` tests must pass unchanged (their temp roots have no lock and no manifest, so all agents are checked as before).
- The shipped set stays generic (`shipped-generic.test.mjs`): the new lib names no project-specific term.

## Review Focus
- Lock-first, then manifest, then all: the order and the fallback when the lock is unreadable JSON (treat as absent lock; do not throw).
- Manifest matching uses the same prefix rule as `frameworkFiles` (entry ending `/` is a prefix, else exact), applied to `.claude/`-prefixed paths.
- `missing` only lists lock- or manifest-named agents absent on disk; with a manifest, only exact (non-`/`) agent entries can be missing.
- `unknown-agent` (a skill naming an agent) still sees project agents through `exists`; that is intended.
- The install test really runs the installed copy (`<target>/.claude/tools/preflight.mjs`), not the worktree's.

## Deferred records
- F23-D1 — left — deferred-backfill core-path cleanup; this step edits preflight files and meets it only by sharing `.claude/tools/lib/` and `.claude/tools/tests/`
- F24-D1 — left — the unit-pane world-prefix wiring is backlog-view work; this step meets it only by sharing `.claude/tools/lib/`
- F24-D2 — left — an unused import in shipped-generic.test.mjs, which this step does not edit; it meets only by sharing `.claude/tools/tests/`
- F34-D2 — left — a dead variable in study-refs.test.mjs, which this step does not edit; it meets only by sharing `.claude/tools/tests/`
- F25-D1 — left — the guarded-scope.md and directory requirement is the rule-file and missing-path checks in `lib/preflight-rules.mjs`, not agent selection; the install test seeds from `examples/toy/`, which carries the workaround; proposed for a new item with the CLAUDE.md false positives

### Context
From `.claude/backlog/items/F35-preflight-checks-shipped-agents-only.md`:
> Done when: an installed preflight checks only the agents the framework ships (named by `.claude/framework.json` or the install lock), so a project's own agents in `.claude/agents` are not checked and cannot fail it; this repo's own run still checks the shipped agents; a test installs into a temp project that has an extra agent and shows preflight passes and still fails on a missing shipped one.

`.claude/tools/preflight.mjs` today (the lines this step changes):
~~~js
// Repo-relative paths of every file the rules read, in a stable order.
function filePaths(root) {
  const paths = ['CLAUDE.md', '.claude/links.md']
  for (const d of listDir(root, '.claude/skills')) paths.push(`.claude/skills/${d}/SKILL.md`)
  for (const f of listDir(root, '.claude/agents')) if (f.endsWith('.md')) paths.push(`.claude/agents/${f}`)
  for (const f of listDir(root, '.claude/rules')) if (f.endsWith('.md')) paths.push(`.claude/rules/${f}`)
  paths.push('.claude/settings.json')
  return paths
}
// loadFiles(root) reads each path, skipping absent ones silently.
// main(): findings = checkConfig({ files: loadFiles(opts.root), exists, isExecutable })
//   lines = [...findings.map((f) => `- ✗ ${f.file}: ${f.rule} — ${f.message}`), ...backlogLines(opts.root)]
~~~
Agent checks in `lib/preflight-rules.mjs`: `isAgent = /^\.claude\/agents\/[^/]+\.md$/`; agents get `missingPaths` and `frontmatterFindings` (needs `name`, `description`, `tools` and a body `output-contract:` line, rule `bad-frontmatter`).

`.claude/framework.json`:
~~~json
{ "include": ["tools/", "core/", "agents/", "skills/", "rules/spec-rules.md", "hooks/guard-write-scope.sh", "hooks/read-log.sh", "hooks/session-digest.sh"],
  "exclude": ["tools/tests/", "core/tests/"] }
~~~
`.claude/tools/lib/install.mjs`: `export const LOCK = '.claude/framework.lock.json'`; the lock is `{ source, ref, commit, files }` with `files` repo-relative (`.claude/agents/planner.md`, ...). `frameworkFiles` maps entries to `'.claude/' + e` and matches with `e.endsWith('/') ? p.startsWith(e) : p === e`. `.claude/framework.json` is protected: install never copies it, so an installed project has a lock and usually no manifest.

CLI: `node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]`. Shipped agents here: implementer, planner, reviewer, saboteur.

`examples/toy/` holds `CLAUDE.md`, `.claude/settings.json`, `.claude/rules/guarded-scope.md`, `.claude/backlog/`, `.claude/tools/tests/.gitkeep`, `docs/superpowers/{plans,specs}/.gitkeep`, `docs/spec.md`, `src/`, `tests/`; `toy-example.test.mjs` installs into a copy and asserts preflight exits 0.

Test helpers in `preflight.test.mjs`: `run(root, ...args)` spawns the CLI with `--root`, `put(root, rel, text)` writes a file.

### Task 1: Select shipped agents in preflight

**Files:**
- Create: `.claude/tools/lib/preflight-agents.mjs`
- Modify: `.claude/tools/preflight.mjs`
- Test: `.claude/tools/tests/preflight-agents.test.mjs`

**Interfaces:**
- Consumes: `.claude/framework.lock.json` (`files`), `.claude/framework.json` (`include`, `exclude`) under `--root`.
- Produces: `shippedAgents({ lock, manifest, agentFiles }) → { check, missing }` (lock and manifest are parsed objects or null; agentFiles are `.claude/agents/<f>.md` paths present); preflight finding line `- ✗ <path>: missing-agent — shipped agent \`<path>\` does not exist`.

- [ ] **Step 1: Write failing tests** in `preflight-agents.test.mjs`: unit cases for `shippedAgents` (lock names a.md, project has a.md and mine.md → check [a.md], missing []; lock names b.md absent → missing [b.md]; manifest `agents/` → check all present; manifest exact `agents/a.md` → only a.md, missing when absent; exclude honoured; neither → all); CLI cases on a temp root: an extra agent with no frontmatter plus a lock naming only a valid agent exits 0; a lock naming an absent agent exits 1 with `missing-agent`; no lock and no manifest still reports the bad agent (`bad-frontmatter`); an unreadable lock falls back without throwing.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/preflight-agents.test.mjs` and see them fail.
- [ ] **Step 3: Implement** `lib/preflight-agents.mjs` and wire it into `preflight.mjs` (read lock/manifest with try/catch → null; filter agent paths in `filePaths`; append `missing-agent` lines before the backlog lines). Update the header comment of `preflight.mjs` to name the rule.
- [ ] **Step 4: Run** the test file, then `node .claude/tools/preflight.mjs` in the worktree: the four agents are still checked (no new findings from this change).
- [ ] **Step 5: Run the full check** from Global Constraints.
- [ ] **Step 6: Commit** — `preflight: check only the framework's shipped agents (lock, else manifest) (F35)`

### Task 2: Installed preflight ignores a project's own agent

**Files:**
- Test: `.claude/tools/tests/preflight-installed.test.mjs`

**Interfaces:**
- Consumes: Task 1 committed at the worktree's HEAD; `install.mjs init`; `examples/toy/`.
- Produces: none (test only).

- [ ] **Step 1: Write the test**: copy `examples/toy/` to a temp dir; `install.mjs init <tmp> --source <repo root> --ref HEAD`; add `.claude/agents/my-agent.md` with no frontmatter; run `<tmp>/.claude/tools/preflight.mjs` (the installed copy) → exit 0 and no line naming `my-agent`; delete `<tmp>/.claude/agents/reviewer.md` → exit 1 with a `missing-agent` line naming it.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/preflight-installed.test.mjs`; it passes against HEAD (Task 1). Check it fails when pointed at `--ref 74e4b6b` (pre-F35) by running that once by hand, then keep `HEAD`.
- [ ] **Step 3: Run the full check** from Global Constraints.
- [ ] **Step 4: Commit** — `test: installed preflight ignores project agents and finds a missing shipped one (F35)`
