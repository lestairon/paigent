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

