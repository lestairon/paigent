### Task 5: install --harness opencode

**Files:**
- Modify: `.claude/tools/install.mjs`, `.claude/tools/lib/install.mjs`
- Test: `.claude/tools/tests/install-opencode.test.mjs` (create), `.claude/tools/tests/install-lib.test.mjs` (modify: add cases only)

**Interfaces:**
- Consumes: `openCodeFiles`, `SOURCES`, `DEFAULT_MODELS`, `TIERS` (Task 4); `artifactPaths` from `../core/lib/artifact-paths.mjs` relative to the tools directory (the target's paths, read from the target); `readAt`, `frameworkFiles`, `planInstall`.
- Produces:
  - In `lib/install.mjs`: `export const GENERATED = ['.opencode/agents/', '.opencode/commands/', '.opencode/plugins/']` and `export function isGenerated(p)`. `allowed` becomes `safePath(p) && (isGenerated(p) || !isProtected(p))`. `isProtected` itself is unchanged.
  - `export function generatedFiles(source, commit, harness, { paths, models }) → { files: string[], contents: { [p]: Buffer }, errors: string[] }`: `[]` when `harness` is absent; for `'opencode'`, `openCodeFiles` with `read = p => readAt(...)` (null on a git error).
  - CLI: `--harness <name>` (only `opencode`, else usage exit 2) and `--model <tier>=<provider/model>` (repeatable; the tier must be in `TIERS`, else exit 2), on both `init` and `sync`.
  - Lock: `{ source, ref, commit, files, harness?, models? }`. `harness` and `models` (overrides only) are written only when set. `sync` takes them from the lock unless the flags are given.
  - `sync`'s `oldFiles` = `frameworkFiles(old commit)` + `generatedFiles(old commit, lock.harness, …).files`. With `--harness opencode`, `init` also prints `opencode: <n> files generated under .opencode/ (agents per role and tier, commands/step.md, plugins/pipeline.js); configure MCP servers in opencode.json yourself`. Generator errors exit 1 and write nothing.

- [ ] **Step 1: Write the failing tests.**
  - `install-lib.test.mjs`: `isGenerated` is true for `.opencode/agents/x.md` and false for `.opencode/opencode.json`, `.opencode/agents/../x` and `docs/x`; `planInstall` writes `.opencode/agents/x.md` when it is listed, and still never plans the existing `bad` list.
  - `install-opencode.test.mjs` builds a fixture source in a temp git repo. It copies the worktree's `.claude/framework.json`, `.claude/agents/`, `.claude/adapters/`, `.claude/tools/lib/` and `.claude/core/lib/` (enough for the generator; the source's files are read at the commit), then commits. Cases:
    1. `init <toy copy> --source S --harness opencode` exits 0, writes the 10 `.opencode/` paths, and lists them in the lock `files` with `harness: 'opencode'` and no `models`.
    2. Exactly one line of stdout starts `opencode:`.
    3. `settings.json` is unchanged.
    4. A target `.claude/paths.json` with `{ "ledger": "work/ledger" }` gives `work/ledger/**` in `reviewer-opus.md`.
    5. `--model opus=x/y` gives `model: x/y` and lock `models: { opus: 'x/y' }`; a following `sync` with no flags keeps `x/y`.
    6. `--model fable=x/y` and `--harness codex` exit 2.
    7. A source commit that drops `saboteur.md`'s fragment exits 1, writes nothing and names the path.
    8. `sync --ref <v2>`, where v2 removes `.claude/adapters/opencode/plugins/pipeline.js`, exits 1 with the generator error, and the old files stay.
    9. A hand-added `.opencode/agents/extra.md` is never deleted by `sync`.
    10. `init` without `--harness` writes nothing under `.opencode/` and prints no `opencode:` line.
    11. The quickstart path: `init` without `--harness`, then `sync <target> --harness opencode`, exits 0, writes all 10 `.opencode/` paths, and the lock gains `harness: 'opencode'`.

  Run them and confirm they fail.
- [ ] **Step 2: Implement.** The existing `install-cli.test.mjs` and `toy-example.test.mjs` pass unedited. Update `USAGE` for the new flags. Run all install tests and the toy test: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): install --harness opencode generates .opencode agents, command and plugin, tracked in the lock`.

