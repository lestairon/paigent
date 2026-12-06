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

