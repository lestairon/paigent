### Task 2: Cross-repo references resolved against sibling repos

**Files:**
- Create: `.claude/tools/lib/backlog-xref.mjs`
- Modify: `.claude/tools/lib/backlog-rules.mjs`, `.claude/tools/lib/backlog-load.mjs`, `.claude/tools/backlog-check.mjs`
- Test: `.claude/tools/tests/backlog-xref.test.mjs` (new)

**Interfaces:**
- Consumes: `meta.depends` from Task 1; `evidence[].text` and `links`.
- Produces: `refsIn(text) → [{ repo, id }]` (token in Global Constraints, link targets stripped first, unique in order) and `splitRef(s) → { repo, id } | null` in `lib/backlog-xref.mjs`; `mainCheckoutOf(root)` and `siblingLookup(root) → (repo) => items[] | null | 'self'` in `lib/backlog-load.mjs` (`'self'` when repo is the main checkout's own directory name; cached per repo); `facts.sibling` in `checkItems` (absent → every cross-repo reference is `xref-unchecked`); findings `xref-unchecked` (level warning: "<repo>:<id> not checked: <repo> is not checked out beside this repo"), `xref-unknown` (error: "<repo>:<id> is not an item in <repo>"); a `'self'` reference is checked as a local id (`unknown-dependency` in depends, `xref-unknown` in evidence). Both `--check`/write and `--summary` pass `sibling: siblingLookup(root)`.

- [ ] **Step 1: Write failing tests** in `backlog-xref.test.mjs`: `refsIn` matches `agent-world:S90`, ignores `agent-world: docs/x.md`, `https://a.b/c`, and a token inside `[x](agent-world:S1)`'s target; rules with a fake `sibling`: null → warning `xref-unchecked`, items lacking the id → `xref-unknown`, items with it → nothing, for both depends and evidence; CLI via `--root` on a temp tree: sibling absent → exit 0 with a `- ! ` line; sibling present without the id → exit 1; with the id → no finding; root as a worktree (`.git` gitdir file + `commondir`) still finds the sibling beside the main checkout; `--summary` shows a warnings line and exits 0.
- [ ] **Step 2: Run `node --test .claude/tools/tests/backlog-xref.test.mjs`, see them fail.**
- [ ] **Step 3: Implement** the xref module, the rules, the loader and the wiring; move `mainCheckoutOf` to `lib/backlog-load.mjs` and import it in `backlog-check.mjs`.
- [ ] **Step 4: Run the full check from Global Constraints; exit 0, and `node .claude/tools/backlog-check.mjs --check` on this repo prints no new line.**
- [ ] **Step 5: Commit** — `F4: resolve repo:id references against sibling repos`

