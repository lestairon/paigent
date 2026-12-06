# Install Command Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** `node .claude/tools/install.mjs init <repo> --ref <ref>` and `node .claude/tools/install.mjs sync <repo> [--ref <ref>]` install the framework files of this repo at a pinned git ref into `<repo>/.claude/`, record the pin, and leave every other file in `<repo>` (backlog, plans, ledgers, the project's own hooks and rules) byte-identical (the item's Done when).
**Architecture:** A committed manifest `.claude/framework.json` lists the framework paths (files or directories, relative to `.claude/`). `lib/install.mjs` (pure planning + git reads) resolves the ref to a commit with `git rev-parse`, lists the manifest's files at that commit with `git ls-tree -r --name-only`, reads each with `git show <commit>:<path>`, and computes an action list against the target's lock file `.claude/framework.lock.json` (`{source, ref, commit, files: [paths]}`). `install.mjs` (CLI) applies it: write listed files, delete files the old lock listed that the new version no longer has, write the lock. It never writes or deletes a path outside the union of the old lock and the new file list, and never one under the protected prefixes. Node built-ins and the `git` binary only; no network.
**Tech Stack:** Node ESM, `node:test`, `node:child_process` execFileSync('git', …).
**Spec:** docs/research-plan.md
**Backlog item:** F3 (F1 › F3)

## Owner decisions
- 2026-12-06 — ruling (planner) — the pin is a git ref of the framework repo (tag or commit) resolved to a full commit id and written in the target's lock; the source is a local path (local only, F1 decision). Why: no remote and no package registry exist yet. Cost if wrong: a later package format replaces the source field; lock shape stays.
- 2026-12-06 — ruling (planner) — `.claude/settings.json` is not installed: it wires the project's own hooks and permissions, so it is project data here. `init` prints the hook lines the framework needs and leaves the file alone. Why: the item says the project's own hooks stay untouched. Cost if wrong: a later step merges settings.
- 2026-12-06 — ruling (planner) — on `init`, a target file at a framework path that differs from the pinned version is a conflict: init refuses with exit 1 naming the paths and writes nothing, unless `--force`. On `sync`, files listed in the old lock are overwritten (they are framework files); an unlisted file at a new framework path is a conflict the same way.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-install-command.md && node --test '.claude/tools/tests/*.test.mjs'`.
- Preflight names two missing paths, `.claude/rules/prompts.md` and `.claude/rules/pure-crates.md`: agent-world rules (prompt caps, pure crates) that cannot touch this step; no persona or cap rise is needed.
- Protected prefixes, never written or deleted by install (checked in lib, tested): `.claude/backlog/`, `.claude/backlog.md`, `.claude/settings.json`, `.claude/settings.local.json`, `.claude/framework.json` of the target, and everything outside `.claude/` (`docs/`, `.superpowers/`). Only the lock file `.claude/framework.lock.json` is written beside the manifest files.
- Manifest (Task 1) lists: `tools/` minus `tools/tests/`, `agents/`, `skills/`, `rules/spec-rules.md`, and the hooks `hooks/guard-write-scope.sh`, `hooks/read-log.sh`, `hooks/session-digest.sh`. The agent-world hooks `paid-run-gate.sh` and `cargo-run-gate.sh` are excluded (track B removes them; F1 decision keeps paid runs in agent-world). Exclusion is by the manifest, so a project's own hook or rule of another name is never touched.
- Tests build throwaway git repos with `mkdtempSync(join(tmpdir(), …))` and `execFileSync('git', …)` (form used by `backlog-view-git.test.mjs`), with `-c user.name=t -c user.email=t@t` and `-c maintenance.auto=false -c gc.auto=0` (F2 found auto-maintenance racing temp-repo listings).
- No change to existing tools or tests, except adding the CLAUDE.md line in Task 3.

## Review Focus
- No code path writes or deletes outside (old lock ∪ new files); the protected-prefix check runs on every action, including deletes read from an old, possibly hand-edited lock.
- A project file seeded in the test target (a backlog item, a plan, a ledger, `hooks/my-hook.sh`, `rules/my-rule.md`, settings.json) is byte-identical after init and after sync; asserted by hashing, not by existence.
- The lock records the full commit id, not the ref name, and sync with no `--ref` reinstalls that commit exactly.
- Paths from git and from the lock are rejected if absolute or containing `..`.

## Deferred records
- none

### Context
Item F3 Scope: "Done when: an `init` and a `sync` command install a pinned framework version into a repo's .claude/, and leave the project's data (backlog, plans, ledgers) and the project's own hooks and rules untouched. Depends on F2." F2 is closed (merged 9138aa3). No open deferred records (grep of `state:.*open` in `.claude/backlog/items/`: none). The spec docs/research-plan.md has no `#### Rules` block, so no rule trace.

Research plan, track M (line 81, 87–88): "Throughout, the framework is developed using a pinned, installed release of itself, the way a compiler builds its next version with its current one. A change in progress never runs the pipeline that is changing it." "| M3 | step | Install command | An `init` and `sync` command installs a pinned framework version into a repo's `.claude/`, leaving the project's data untouched (backlog, plans, ledgers) | M2 |" and M4 "The framework copies are replaced by the install" (later step, agent-world side). M6 later runs `init` on a fresh `research` repo, so init must work on a repo with no `.claude/`.

F1 Decisions: paid runs stay in agent-world (its run gates stay there); local only.

Repo layout at 6efdf3f under `.claude/`: `agents/` (implementer, planner, reviewer, saboteur), `skills/step/SKILL.md`, `tools/*.mjs`, `tools/lib/*.mjs`, `tools/backlog-view/` (server, routes, static/), `tools/tests/` (+ fixtures), `rules/spec-rules.md`, `hooks/` (guard-write-scope.sh, cargo-run-gate.sh, paid-run-gate.sh, read-log.sh, session-digest.sh), `backlog/items/`, `backlog.md`, `settings.json` (wires session-digest, read-log, paid-run-gate, cargo-run-gate). Tools resolve their repo root from `import.meta.url` (backlog-check: `join(dirname(fileURLToPath(import.meta.url)), '..', '..')`), so installed copies act on the target repo.

### Task 1: Manifest and install planning library

**Files:**
- Create: `.claude/framework.json`, `.claude/tools/lib/install.mjs`
- Test: `.claude/tools/tests/install-lib.test.mjs`

**Interfaces:**
- Consumes: git binary.
- Produces: `resolveCommit(source, ref) -> sha`, `frameworkFiles(source, commit) -> string[]` (paths relative to repo root, from the manifest at that commit, directories expanded, `tools/tests/` excluded), `readAt(source, commit, path) -> Buffer`, `planInstall({mode, target, files, contents, oldLock, force}) -> {writes, deletes, conflicts}`, `isProtected(path)`, `safePath(path)`.

- [ ] **Step 1: Write failing tests** in install-lib.test.mjs on a temp source repo with a small manifest: resolveCommit of a tag gives the full sha; frameworkFiles expands a directory, excludes tests, lists files at the commit not the working tree; planInstall on an empty target writes all; on init with a differing existing file gives a conflict (none with force); on sync deletes a file in oldLock missing from new files; never plans a protected path or one with `..`, even when oldLock lists it.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/install-lib.test.mjs`, see it fail.
- [ ] **Step 3: Implement** framework.json (shape `{"include": [...], "exclude": [...]}`, entries as in Global Constraints) and lib/install.mjs.
- [ ] **Step 4: Run the full check**; it passes.
- [ ] **Step 5: Commit** "F3: framework manifest and install planning library".

### Task 2: install.mjs init and sync CLI

**Files:**
- Create: `.claude/tools/install.mjs`
- Test: `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: Task 1 lib.
- Produces: CLI `install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]` and `install.mjs sync <target> [--ref <ref>]`; source defaults to this repo's root, ref defaults to `HEAD` on init and to the lock's commit on sync; exit 0 done, 1 conflict or missing lock (sync without a lock, init with one: "use sync"), 2 usage. Writes `<target>/.claude/framework.lock.json` `{source, ref, commit, files}`, where `files` is `frameworkFiles(source, commit)` (the whole framework list at that commit), never `plan.writes`, which omits files already byte-identical; prints the settings.json hook lines on init.

- [ ] **Step 1: Write failing tests** spawning the CLI on a temp source repo with two tagged versions (v1, v2: v2 changes a tool, adds one, removes one) and a temp target seeded with project files (`.claude/backlog/items/X1.md`, `.claude/backlog.md`, `docs/superpowers/plans/p.md`, `.superpowers/sdd/s/progress.md`, `.claude/hooks/my-hook.sh`, `.claude/rules/my-rule.md`, `.claude/settings.json`): init --ref v1 installs v1 bytes and the lock with v1's sha; sync --ref v2 updates, adds, deletes the removed file; sync with no ref is a no-op; a conflict on init exits 1 and writes nothing; every seeded project file hashes the same after each command; init on a target with no `.claude/` works; after init on a target where every framework file is already identical (empty `plan.writes`), the lock's `files` still equals `frameworkFiles` at that commit, so a later sync deletes a file v2 removes.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/install-cli.test.mjs`, see it fail.
- [ ] **Step 3: Implement** install.mjs (thin: parse args, call lib, apply writes then deletes, write the lock last with `files` from `frameworkFiles(source, commit)`, not from `plan.writes`; the lib treats the lock path as protected, so the CLI writes it directly).
- [ ] **Step 4: Run the full check**; it passes.
- [ ] **Step 5: Commit** "F3: install.mjs init and sync".

### Task 3: Document the install

**Files:**
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: Task 2 CLI.
- Produces: one CLAUDE.md bullet naming `node .claude/tools/install.mjs init|sync`, the lock file, and that settings.json is the project's to wire. The "Pinned self" bullet keeps its text (switching this repo to an installed copy is not this step).

- [ ] **Step 1: Add the bullet.**
- [ ] **Step 2: Run the full check**; it passes.
- [ ] **Step 3: Commit** "F3: document init and sync".
