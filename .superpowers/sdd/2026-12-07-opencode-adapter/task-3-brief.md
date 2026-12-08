### Task 3: OpenCode plugin: read log and session digest

**Files:**
- Create: `.claude/adapters/opencode/plugins/pipeline.js`
- Test: `.claude/tools/tests/opencode-plugin.test.mjs` (create)

**Interfaces:**
- Consumes: at runtime, `<directory>/.claude/tools/lib/read-log.mjs` (`readRow`, `logPath`) and `<directory>/.claude/hooks/session-digest.sh`, through a dynamic `import()` of a file URL and `spawnSync('bash', [...], { timeout: 10000 })`.
- Produces: one named export, `export const PipelinePlugin = async (ctx) => hooks`. Export nothing else: OpenCode may treat every export as a plugin. Here `directory = ctx.directory ?? ctx.location?.directory ?? ctx.worktree`, and `hooks` is `{ 'tool.execute.before': async (input, output) => void, 'tool.execute.after': async (input, output) => void }`.

- [ ] **Step 1: Write the failing test** `opencode-plugin.test.mjs`. It makes a temp dir `D` with `.claude/tools/lib/read-log.mjs` copied from the repo and a stub `.claude/hooks/session-digest.sh` that echoes `DIGEST-LINE`, then imports the plugin by file URL. Cases:
  1. `before({ tool: 'read', sessionID: 's1', callID: 'c1' }, { args: { filePath: '/p/a.md' } })`, then `after({ tool: 'read', sessionID: 's1', callID: 'c1' }, out)` with `out = { title: '', output: 'abc', metadata: {} }`. This appends one row to `D/.claude/.cache/reads.jsonl` with `tool: 'Read'`, `path: '/p/a.md'`, `session: 's1'`, `chars: 3`, `partial: false` and `agent_type: 'main'`.
  2. `args.offset` set gives `partial: true`.
  3. `codebase-memory-mcp_get_code_snippet` with `args: { qualified_name: 'm.f' }` gives `tool: 'mcp__codebase-memory-mcp__get_code_snippet'` and `symbol: 'm.f'`.
  4. Tool `bash` writes no row.
  5. With `ctx = { directory: D + '/.worktrees/x' }`, where the fixture also copies the lib and the digest stub into `D/.worktrees/x/` (a real worktree is a full checkout), the row goes to `D/.claude/.cache/reads.jsonl` (the main checkout, through `logPath`).
  6. The first `after` of session `s1` leaves `out.output` ending with a `--- backlog digest ---` line followed by a `DIGEST-LINE` line, and a second `after` in `s1` adds nothing. The first `after` of `s2` adds it once.
  7. With the digest script deleted and `read-log.mjs` replaced by a file that throws on import, neither hook throws and `out.output` is unchanged.

  Run it and confirm it fails.
- [ ] **Step 2: Write the plugin.**
  - Args are captured by `callID` in `before` and deleted in `after`.
  - The tool-name map and the payload follow the Owner decisions ruling.
  - The lib is imported once, lazily, inside a `try`.
  - The digest runs once per process and is cached. It is appended once per `sessionID`, only when the script exits 0 with non-empty stdout.
  - Every hook body is wrapped in `try {} catch {}`.
  - A header comment names the matrix rows (5, 6, 9) its hook names and `ctx` fields come from, and says they are unverified until the trial (`docs/opencode-trial.md`).

  Run the test: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): OpenCode plugin logs reads through read-log.mjs and adds the backlog digest once per session`.

