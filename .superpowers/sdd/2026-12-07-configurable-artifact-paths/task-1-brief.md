### Task 1: The artifact-paths reader

**Files:**
- Create: `.claude/core/lib/artifact-paths.mjs`
- Test: `.claude/core/tests/artifact-paths.test.mjs` (new)

**Interfaces:**
- Consumes: nothing.
- Produces: `DEFAULT_PATHS` (frozen `{ plans: 'docs/superpowers/plans', specs: 'docs/superpowers/specs', ledger: '.superpowers/sdd' }`), `CONFIG_FILE = '.claude/paths.json'`, `parseArtifactPaths(text)` → `{ ok: true, paths } | { ok: false, error }` (null text → defaults), `artifactPaths(root)` → paths (reads `<root>/.claude/paths.json`; throws an `Error` naming the file on invalid content).

- [ ] **Step 1: Tests first (red).** Absent file → defaults; `{}` → defaults; one key set → that key replaced, others default; trailing slash and `./` stripped; absolute path, `..` segment, empty string, non-string value, unknown key, malformed JSON → `ok: false` with the key named; `artifactPaths` on a temp dir with a file.
- [ ] **Step 2: Implement** with `node:fs` and `node:path` only. Run the tests: green.
- [ ] **Step 3: Full check** (Global Constraints).
- [ ] **Step 4: Commit** `feat(F40): artifact-paths reader with today's defaults`

