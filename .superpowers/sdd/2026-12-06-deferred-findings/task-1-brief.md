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

