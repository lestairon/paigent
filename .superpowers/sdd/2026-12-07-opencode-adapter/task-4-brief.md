### Task 4: Generator for the OpenCode adapter files

**Files:**
- Create: `.claude/tools/lib/opencode-adapter.mjs`
- Test: `.claude/tools/tests/opencode-adapter.test.mjs` (create)
- Modify: `.claude/tools/tests/harness-fragment.test.mjs` (F42-D2)

**Interfaces:**
- Consumes: `splitPrompt`, `fragmentMarkers` from `./harness-fragment.mjs`; `DEFAULT_PATHS` shape (Context); Tasks 1–3's files as input text.
- Produces (pure, no IO, never reads the disk):
  - `export const ROLES = ['planner', 'implementer', 'reviewer', 'saboteur']`
  - `export const TIERS = ['opus', 'sonnet']`
  - `export const DEFAULT_MODELS = { opus: 'anthropic/claude-opus-4-5', sonnet: 'anthropic/claude-sonnet-4-5' }`
  - `export const SOURCES = { agent: r => '.claude/agents/' + r + '.md', fragment: r => '.claude/adapters/opencode/fragments/' + r + '.md', command: '.claude/adapters/opencode/commands/step.md', plugin: '.claude/adapters/opencode/plugins/pipeline.js' }`
  - `export function agentFrontmatter(role, tier, { paths, models }) → string`: the `---` block, with `description` copied from the source agent by `openCodeFiles`, `mode: subagent`, `model: <models[tier]>` and an ordered `permissions:` list.
  - `export function openCodeFiles({ read, paths, models }) → { files: { [path]: string }, errors: string[] }`. `read(p)` returns a source file's text or `null`. Output paths are `.opencode/agents/<role>-<tier>.md` (8), `.opencode/commands/step.md` and `.opencode/plugins/pipeline.js`. A missing source, or an agent whose `splitPrompt` has errors or not exactly one `claude-code` fragment, gives an error naming the path, and that file is not emitted.

- [ ] **Step 1: Write the failing test** `opencode-adapter.test.mjs`. `read` reads the real repo files. Cases:
  1. Exactly the 10 output paths, `errors: []`.
  2. Each agent file's body equals the source agent's body with only the frontmatter and the fragment block replaced. Recompose it from `splitPrompt` and compare whole.
  3. `splitPrompt` of each generated agent gives one fragment with `harness: 'opencode'` whose text is the Task 1 fragment, and `harnessSyntaxHits` over its shared and fragment lines is `[]`.
  4. Permissions per role, read from the frontmatter text:
     - planner: `edit * deny`, then `allow` for `<plans>/**`, `.worktrees/*/<plans>/**`, `<ledger>/**` and `.worktrees/*/<ledger>/**`; `bash * deny`;
     - reviewer: the ledger pair only;
     - implementer: `edit * allow`;
     - saboteur: `edit * deny` and nothing allowing edit;
     - every role: `subagent * deny`.
  5. With `paths = { plans: 'work/plans', specs: 'work/specs', ledger: 'work/ledger' }`, the globs use `work/…`.
  6. `models` override: `{ opus: 'x/y' }` gives `model: x/y` in the `-opus` files and the default in the `-sonnet` files.
  7. The command and plugin outputs equal their sources byte for byte.
  8. `read` returning `null` for `.claude/agents/saboteur.md` gives an error naming it, and no `saboteur-*` files.

  Also tighten `harness-fragment.test.mjs`'s positive-sample test (F42-D2) so each sample's hit names are *exactly* `[<its pattern>]`. Change a sample only where it matched two patterns. Run both files and confirm the new file fails.
- [ ] **Step 2: Implement** `opencode-adapter.mjs`.
  - The new block is `fragmentMarkers('opencode').begin`, a blank line, the fragment text trimmed of trailing newlines, a blank line, then `end`. It replaces the lines `from`..`to` of the `claude-code` fragment.
  - The YAML is written by hand, with each `resource` double-quoted.
  - Write a header comment that names matrix rows 2–4 as the source of the frontmatter shape and calls it unverified.

  Run both test files: pass.
- [ ] **Step 3: Run the full check.** It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): generator builds OpenCode agents per role and tier with path-limited permissions, plus the command and plugin`.

