### Task 2: study-refs CLI: dry-run, apply, scan

**Files:**
- Create: `scripts/study-refs.mjs`, `scripts/study-refs-leave.json`
- Test: `.claude/tools/tests/study-refs-cli.test.mjs`

**Interfaces:**
- Consumes: `tokens`, `rewrite` from Task 1; `siblingLookup` from `.claude/tools/lib/backlog-load.mjs`.
- Produces: `node scripts/study-refs.mjs [--root <dir>] [--apply | --scan]`. Walks every file under `<root>/docs/studies` (sorted, all extensions; binary files with a NUL byte skipped and counted). Dry-run (default) prints `<file>:<line>` with the old and new line for every change and a total, writes nothing, exits 0. `--apply` writes only changed `.md` files and prints the same lines. `--scan` prints one line per non-prefixed token (`<file>:<line> <id> <cls>`), per-class counts and the total; exits 1 when any token is `reference` or when a leave entry matches no token (a dead line key); prints `checked: <n> ids against agent-world` when the sibling is present; then checks each distinct prefixed id: sibling `null` → prints `unchecked: agent-world is not checked out` and exits 0 (if nothing else failed); sibling present and an id missing → `unknown: agent-world:<id>`, exit 1. The leave file holds the two entries named in the rulings.

- [ ] **Step 1: Write failing tests** with `mkdtempSync(join(tmpdir(), …))` trees: a parent holding `agent-pipeline/docs/studies/…` and, per case, `agent-world/.claude/backlog/items/S13-x.md`; one case as a worktree (`agent-pipeline/.worktrees/x/.git` a `gitdir:` file with `commondir`, as in `backlog-load.test.mjs`) proving the sibling resolves beside the main checkout. Cases: dry-run lists and writes nothing; `--apply` then a second `--apply` prints no change; `.csv` untouched; `--scan` before apply exits 1, after apply exits 0 with sibling present; sibling absent → "unchecked", exit 0; sibling lacking a prefixed id → exit 1.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/study-refs-cli.test.mjs`; expect failures.
- [ ] **Step 3: Implement** `scripts/study-refs.mjs` and `scripts/study-refs-leave.json`.
- [ ] **Step 4: Run** `node scripts/study-refs.mjs` on the real tree (dry-run only) and read its output for false positives against the rulings; fix the library (with a test) for any, then run the full check; exit 0.
- [ ] **Step 5: Commit** `F34: study-refs CLI with dry-run, apply and scan` with the trailer line.

