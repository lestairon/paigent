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

