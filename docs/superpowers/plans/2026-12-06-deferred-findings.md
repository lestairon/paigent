# Deferred Findings Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** Fix the three open deferred records F3-D1, F3-D2 and F4-D1 (the item's Done when): install sync deletes only files the old commit really shipped, the installer refuses to write or delete through a symlink inside the target's `.claude/`, and a `repo:id` naming this repo reports one finding whether it sits in `depends` or in evidence.
**Architecture:** `lib/install.mjs` (planning) gains the old commit's framework file set as an input to `planInstall` and a `symlinkIn(target, path)` check; `install.mjs` (CLI) computes the old set with `frameworkFiles(source, oldLock.commit)` and stops with exit 1 before any write when the plan reports symlinks. `lib/backlog-rules.mjs` routes a self-repo `repo:id` in `depends` and in evidence through one check.
**Tech Stack:** Node ESM, `node:test`, `node:assert/strict`, `node:fs` temp dirs, git fixtures as the existing install tests build them; no dependencies, no cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F6

## Owner decisions
- 2026-12-06 — ruling (planner) — F3-D1: sync deletes a path only when it is in the old lock's `files` AND in `frameworkFiles(source, oldLock.commit)` (the framework set the old commit really shipped). A lock entry the old commit did not ship is ignored: never deleted, never treated as owned for overwrite. Why: the lock is a hand-editable file, the commit is not; this keeps the delete rule (files the framework dropped go away) while a forged entry cannot reach a project file. Cost if wrong: a file the old commit shipped and the project later edited by hand is still deleted when the framework drops it, as today.
- 2026-12-06 — ruling (planner) — F3-D2: before any write or delete, every path component from `<target>/.claude` down to the file (and the lock path) is checked with `lstatSync`; a symlink at any existing component is a finding `symlinks` in the plan, and the CLI prints them and exits 1 with nothing written, even with `--force`. The target directory itself may be a symlink. Why: a symlink inside `.claude/` is the case that writes outside it; refusing is simpler and safer than resolving. Cost if wrong: a project that symlinks `.claude/tools` on purpose must unlink it to install.
- 2026-12-06 — ruling (planner) — F4-D1: the finding follows the form written, never the place: a bare id in `depends` that names no item stays `unknown-dependency`; a `repo:id` that names this repo and no item is `xref-unknown` in `depends` and in evidence alike, with the message `<repo>:<id> is not an item in <repo> (this repo)`; `<this repo>:<own id>` in `depends` stays `self-dependency`. Why: one rule for the same text, so a reader is not confused. Cost if wrong: one rule name changes in one branch.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-deferred-findings.md && node --test '.claude/tools/tests/*.test.mjs'`.
- Preflight names `.claude/rules/prompts.md` and `.claude/rules/pure-crates.md` (agent-world rules, cannot touch this step) and `.claude/framework.lock.json` (an install-target file; this repo is the source): name them and go on. No persona or cap rise.
- `lib/backlog-rules.mjs` and `lib/backlog-xref.mjs` stay pure (no IO). `planInstall` may read the target (it already does with `existsSync`); git reads stay in `frameworkFiles`/`readAt`.
- Work only in the worktree `/home/lestairon/projects/agent-pipeline/.worktrees/F6-deferred-findings`. Raw grep/find in Bash are gated: use the fff tools or Read.
- Item and record files are not edited by tasks: close-out applies `## Deferred records`.

## Review Focus
- Task 1: a lock entry absent from the old commit's framework set is neither deleted nor overwritten as owned; a real dropped framework file is still deleted; init is unchanged.
- Task 2: no write, mkdir, delete or lock write happens when any symlink is found (the check runs before the first filesystem change); `--force` does not bypass it; a symlinked target root still works.
- Task 3: the same `thisrepo:<missing>` text gives `xref-unknown` in `depends` and in evidence; bare ids and sibling refs are unchanged; `thisrepo:<own id>` in `depends` is still `self-dependency`.

## Deferred records
- F3-D1 — taken — Task 1
- F3-D2 — taken — Task 2
- F4-D1 — taken — Task 3

### Context
`.claude/tools/lib/install.mjs` (current, relevant part):
~~~js
export function planInstall({ mode, target, files, contents, oldLock, force }) {
  const locked = new Set((oldLock && Array.isArray(oldLock.files) ? oldLock.files : []).filter(allowed));
  const next = files.filter(allowed);
  const nextSet = new Set(next);
  const writes = [], conflicts = [], deletes = [];
  for (const p of next) {
    const abs = join(target, p);
    const buf = contents[p];
    if (!Buffer.isBuffer(buf)) throw new Error('no contents for ' + p);
    if (sameFile(abs, buf)) continue;
    const owned = mode === 'sync' && locked.has(p);
    if (existsSync(abs) && !owned && !force) conflicts.push(p);
    else writes.push(p);
  }
  for (const p of locked) if (!nextSet.has(p) && existsSync(join(target, p))) deletes.push(p);
  return { writes, deletes: deletes.sort(), conflicts };
}
~~~
`PROTECTED` = `.claude/backlog/`, `.claude/backlog.md`, `.claude/settings.json`, `.claude/settings.local.json`, `.claude/framework.json`, the lock; `allowed = safePath && !isProtected`. `frameworkFiles(source, commit)` lists the manifest's files at a commit.

`.claude/tools/install.mjs` (sync branch and apply):
~~~js
    oldLock = JSON.parse(readFileSync(lockPath, 'utf8'));
    source = oldLock.source;
    ref = o.ref || oldLock.commit;
  ...
  const plan = planInstall({ mode: o.mode, target: o.target, files, contents, oldLock, force: o.force });
  if (plan.conflicts.length) { ...; return 1; }
  for (const p of plan.writes) { mkdirSync(dirname(abs), { recursive: true }); writeFileSync(abs, contents[p]); }
  for (const p of plan.deletes) unlinkSync(join(o.target, p));
  mkdirSync(dirname(lockPath), { recursive: true });
  writeFileSync(lockPath, JSON.stringify({ source, ref, commit, files }, null, 2) + '\n');
~~~

`.claude/tools/lib/backlog-rules.mjs` (dependency and evidence references):
~~~js
    const checkLocal = (d) => {
      if (d === id) add(id, 'self-dependency', `${id} depends on itself`)
      else if (!byId.has(d)) add(id, 'unknown-dependency', `depends names ${d}, which is not an item`)
    }
    const checkRef = ({ repo, id: rid }) => {
      const sib = facts.sibling ? facts.sibling(repo) : null
      if (sib === 'self') return 'local'
      ...
    }
    for (const d of it.meta.depends ?? []) {
      if (!d.includes(':')) { checkLocal(d); continue }
      const ref = splitRef(d)
      if (ref === null) add(id, 'unknown-dependency', `depends names ${d}, which is not an item`)
      else if (checkRef(ref) === 'local') checkLocal(ref.id)
    }
    const evidenceRefs = refsIn(it.evidence.map((e) => e.text).join('\n'))
    for (const ref of evidenceRefs) {
      if (checkRef(ref) === 'local' && !byId.has(ref.id)) {
        add(id, 'xref-unknown', `${ref.repo}:${ref.id} is not an item in ${ref.repo}`)
      }
    }
~~~
`.claude/tools/tests/backlog-xref.test.mjs` builds items with `item(id, { depends, evidence })` and `facts(sibling)`, and asserts `rules(findings)` as `rule:level` strings.

Records (from `.claude/backlog/items/F3-install-command.md`, `F4-cross-repo-refs.md`):
- F3-D1 — sync deletes any file the old lock lists that the new version lacks, so a hand-edited lock naming a non-protected .claude/ project file (e.g. .claude/hooks/my-hook.sh) gets it deleted.
- F3-D2 — the installer follows symlinks in the target: a project .claude/tools that is a symlink makes init or sync write outside .claude/.
- F4-D1 — a repo:id naming this repo itself gives `unknown-dependency` in `depends` but `xref-unknown` in evidence when the id does not exist.

### Task 1: Sync deletes only files the old commit shipped (F3-D1)
**Files:**
- Modify: `.claude/tools/lib/install.mjs`, `.claude/tools/install.mjs`
- Test: `.claude/tools/tests/install-lib.test.mjs`, `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: `frameworkFiles(source, commit)`, the lock `{ source, ref, commit, files }`.
- Produces: `planInstall({ mode, target, files, contents, oldLock, oldFiles, force })` where `oldFiles` (array, sync only) is the framework set at `oldLock.commit`; `locked` = old lock files ∩ `oldFiles` ∩ allowed.

- [ ] **Step 1: Write failing tests.** Lib: a sync plan whose old lock lists `.claude/hooks/my-hook.sh` (existing in target, not in `oldFiles`, not in `files`) has no delete for it; a path in both lock and `oldFiles` but not `files` is deleted; a lock entry not in `oldFiles` that is also in `files` and differs on disk is a conflict, not a write. CLI: init a fixture target, add `.claude/hooks/my-hook.sh` and hand-append it to the lock's `files`, run sync to a later commit; the file survives.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/install-lib.test.mjs .claude/tools/tests/install-cli.test.mjs`; the new tests fail.
- [ ] **Step 3: Implement.** Add `oldFiles` to `planInstall` (missing → empty set, so a lock alone owns nothing); in the CLI's sync branch compute `oldFiles = frameworkFiles(source, oldLock.commit)` and pass it.
- [ ] **Step 4: Run the full check**; it exits 0.
- [ ] **Step 5: Commit** `F6: install sync deletes only files the old commit shipped (F3-D1)`.

### Task 2: Installer refuses symlinks inside .claude (F3-D2)
**Apart:** a different risk (filesystem traversal vs. lock trust) that a reviewer can reject on its own.
**Files:**
- Modify: `.claude/tools/lib/install.mjs`, `.claude/tools/install.mjs`
- Test: `.claude/tools/tests/install-lib.test.mjs`, `.claude/tools/tests/install-cli.test.mjs`

**Interfaces:**
- Consumes: `planInstall` from Task 1.
- Produces: `export function symlinkIn(target, p)` → the first symlinked component (repo-relative) of `p` from `.claude` down, or null; `planInstall` returns `{ writes, deletes, conflicts, symlinks }`, `symlinks` covering every write, delete and the lock path.

- [ ] **Step 1: Write failing tests.** Lib: `symlinkIn` finds a symlinked `.claude/tools`, a symlinked file, a symlinked `.claude`, returns null for plain paths and missing components, and ignores a symlinked target root. CLI: with `.claude/tools` a symlink to an outside temp dir, `init` and `init --force` and `sync` exit 1, print the symlink, and the outside dir and the target stay unchanged (no lock written on init).
- [ ] **Step 2: Run** the two test files; the new tests fail.
- [ ] **Step 3: Implement** `symlinkIn` with `lstatSync` per component (ENOENT ends the walk); collect `symlinks` in `planInstall`; in the CLI check `plan.symlinks` before conflicts and before any mkdir/write/unlink, print `install: symlinks in target; nothing written:` plus one line each, return 1.
- [ ] **Step 4: Run the full check**; it exits 0.
- [ ] **Step 5: Commit** `F6: installer refuses symlinks inside .claude (F3-D2)`.

### Task 3: One finding for a self-repo repo:id (F4-D1)
**Files:**
- Modify: `.claude/tools/lib/backlog-rules.mjs`, `CLAUDE.md`
- Test: `.claude/tools/tests/backlog-xref.test.mjs`

**Interfaces:**
- Consumes: `facts.sibling(repo)` → `'self'` for this repo.
- Produces: findings — `depends: [<this repo>:F99]` (missing) → `xref-unknown` with message `<repo>:F99 is not an item in <repo> (this repo)`; same text in evidence → the same rule and message; `<this repo>:<own id>` in depends → `self-dependency`; bare `F99` → `unknown-dependency`.

- [ ] **Step 1: Write failing tests** in `backlog-xref.test.mjs` for the four cases above, using `facts((r) => r === 'agent-pipeline' ? 'self' : null)`.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/backlog-xref.test.mjs`; the depends case fails.
- [ ] **Step 3: Implement** a `checkSelfRef(ref)` used by both loops: own id → `self-dependency` (depends only), missing id → `xref-unknown` with the message above. Update the CLAUDE.md cross-repo paragraph: a `repo:id` naming this repo must name an item here (`xref-unknown`).
- [ ] **Step 4: Run the full check**; it exits 0.
- [ ] **Step 5: Commit** `F6: same finding for a self-repo repo:id in depends and evidence (F4-D1)`.
