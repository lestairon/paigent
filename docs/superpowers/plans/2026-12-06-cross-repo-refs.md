# Cross-Repo References Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** `backlog-check` accepts `repo:id` references in an item's dependencies and evidence, resolves each against the sibling repo's backlog when that repo is checked out beside this one, and reports it as unchecked (a warning, exit 0) when it is not (the item's Done when).
**Architecture:** Dependencies become a frontmatter inline list `depends: [F2, agent-world:S90]` (parsed like `tests`). `lib/backlog-xref.mjs` (pure) finds `repo:id` tokens in `depends` and in evidence text. `lib/backlog-rules.mjs` checks local dependency ids and, through an injected fact `facts.sibling(repo)` (→ the sibling's parsed items, or null when not checked out), cross-repo ids. `lib/backlog-load.mjs` (the one lib module that reads files) gains `siblingLookup(root)`, which locates siblings beside the main checkout. `backlog-check.mjs` wires the fact into `--check`, the write mode and `--summary` (file reads only, so `--summary` stays git-free).
**Tech Stack:** Node ESM, `node:test`, `node:assert/strict`, `node:fs` temp dirs; no dependencies, no cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F4 (F1 › F4)

## Owner decisions
- 2026-12-06 — ruling (planner) — dependencies are recorded as a frontmatter inline list `depends: [F2, agent-world:S90]`; the existing prose "Depends on F2." in `## Scope` is left as it is and not parsed. Why: no tool reads dependencies today (`/step` SKILL.md reads only a split proposal's `**Depends on:**`), a list key reuses the `tests` parsing, and prose parsing would be fragile. Cost if wrong: a later step migrates the field name; items carry few dependencies.
- 2026-12-06 — ruling (planner) — a sibling repo named `<repo>` is the directory `<dirname(main checkout)>/<repo>`, where the main checkout is the root itself, or the checkout a worktree root points at (`mainCheckoutOf`). "Checked out" means `<sibling>/.claude/backlog/items/` exists. A `repo` equal to the main checkout's own directory name is a local reference. Why: the three repos sit side by side under one projects directory, and from a worktree `dirname(root)` is `.worktrees/`. Cost if wrong: a later step adds a configured path map; the fact interface stays.
- 2026-12-06 — ruling (planner) — findings: a `repo:id` whose sibling is not checked out is the warning `xref-unchecked` (exit 0); a sibling that is checked out but has no item with that id is the error `xref-unknown`; a local `depends` id with no item is the error `unknown-dependency`. Evidence references with an absent sibling are warnings too. Why: the spec says "reports them as unchecked rather than trusting them"; a present sibling that contradicts the reference is a real contradiction. Cost if wrong: a level changes in one table.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-cross-repo-refs.md && node --test '.claude/tools/tests/*.test.mjs'`.
- Preflight names two missing paths, `.claude/rules/prompts.md` and `.claude/rules/pure-crates.md`: agent-world rules that cannot touch this step; no persona or cap rise is needed.
- `lib/backlog-rules.mjs`, `lib/backlog-parse.mjs` and `lib/backlog-xref.mjs` stay pure (no IO); file reads go in `lib/backlog-load.mjs`. `--summary` must stay git-free.
- A reference token is `/\b([a-z][a-z0-9-]*):([A-Z]+[0-9]+)\b/`: lowercase repo, then an uppercase-letter prefix and digits. It must not match `https://…`, `agent-world: docs/…` (space after the colon, as in every item's first evidence line) or commit text. In evidence, tokens inside markdown link targets are not references (links stay path checks).
- No item file is edited (the planner does not, and the implementer must not either): existing items have no `depends:` key and keep passing.
- Tests build throwaway directory trees with `mkdtempSync(join(tmpdir(), …))`: a parent holding `agent-pipeline/` and, per case, a sibling `agent-world/.claude/backlog/items/`. A worktree case writes `<parent>/agent-pipeline/.worktrees/x/.git` as a `gitdir:` file with a `commondir`, the same shape `mainCheckoutOf` reads.

## Review Focus
- From a worktree root, siblings resolve beside the main checkout, not beside `.worktrees/` (a test proves it).
- The token does not fire on the existing items' evidence (`agent-world: docs/research-plan.md`) or on URLs; `--check` on this repo still exits 0 with no new finding.
- Absent sibling → warning only, exit 0; present sibling lacking the id → error, exit 1.
- `mainCheckoutOf` moves to `lib/backlog-load.mjs` unchanged in behaviour, and `backlog-check.mjs` imports it (one copy).

## Deferred records
- F3-D1 — left — install sync deletion rule; this step touches only the backlog checker, not install.mjs
- F3-D2 — left — installer symlink handling; this step touches only the backlog checker, not install.mjs

### Context
Item F4 Scope: "Done when: the checker accepts `repo:id` in dependencies and evidence, resolves it when the sibling repo is checked out, and reports it as unchecked otherwise. Depends on F2."

Spec (docs/research-plan.md, "Where the items live"): "There are three repos, and each keeps its own backlog in its own `.claude/backlog/`." Repos: `agent-pipeline` (prefix F), `research` (R), the Rust project (S, it is `agent-world`). "Cross-repo dependencies and evidence are written as `repo:id` (for example `agent-pipeline:F12`). Until the checker resolves them (M5), it reports them as unchecked rather than trusting them." Row M5: "The checker accepts `repo:id` in dependencies and evidence. It resolves them when the sibling repo is checked out and reports them as unchecked otherwise."

Existing references in this repo: F1 Scope "agent-world tracks its own side as agent-world:S90 (unchecked until F3)." (Scope prose, not checked by this step). Every item's first evidence line reads "from track M of the research plan (agent-world: docs/research-plan.md)" (space after colon: not a reference).

`lib/backlog-parse.mjs` frontmatter lists (the only list key is `tests`):
~~~js
  for (const [key, value] of Object.entries(meta)) {
    if (key === 'tests') {
      if (!Array.isArray(value)) errors.push('tests must be an inline list, e.g. [K1, K2]')
    } else if (Array.isArray(value)) {
      errors.push(`${key} must be a single value, not a list`)
    }
  }
~~~
Evidence lines parse to `{ date, text, links }` where `links` are markdown link targets (`LINK = /\[[^\]]*\]\(([^)\s]+)\)/g`).

`lib/backlog-rules.mjs`: `checkItems(items, facts)` is pure; findings are `{ id, rule, message }` (add `level: 'warning'` for warnings). Facts today: `exists`, `isFile`, `onMain`, `requireGit`. Links are filtered by `isRepoPath = (link) => !/^[a-z][a-z0-9+.-]*:/i.test(link) && !link.startsWith('#')`, so a `repo:id` link target is skipped as a scheme today. The `tests` key check: `if (byId.get(k)?.meta.kind !== 'criterion') add(id, 'unknown-criterion', …)`.

`lib/backlog-render.mjs` `reportLines`: "A finding is an error unless its level is 'warning'; errors print first as `- ✗ `, warnings as `- ! `. Only errors set exit 1." `renderSummary` counts warnings in one line.

`lib/backlog-load.mjs`: "The one module in lib/ that reads files; it never writes." `loadItems(root)` reads `<root>/.claude/backlog/items/*.md` sorted and returns parsed items ([] when the dir is absent).

`backlog-check.mjs` builds facts in two places: `summary(root)` → `checkItems(items, { exists, onMain: () => null })`, and `main()` → `checkItems(items, { exists, isFile, onMain: gitFacts(opts.root), requireGit: true })`. It defines (to be moved):
~~~js
function mainCheckoutOf(root) {
  try {
    const dotGit = join(root, '.git')
    if (!statSync(dotGit).isFile()) return null
    const m = /^gitdir:\s*(.+?)\s*$/m.exec(readFileSync(dotGit, 'utf8'))
    if (!m) return null
    const gitdir = resolve(root, m[1])
    const common = readFileSync(join(gitdir, 'commondir'), 'utf8').trim()
    if (common === '') return null
    return dirname(resolve(gitdir, common))
  } catch {
    return null
  }
}
~~~
It is also used by `liveRun` and `historyLookup`. `--root D` acts on D (tests use it).

`/step` SKILL.md reads no item dependency field: its only dependency reads are a split proposal's `**Depends on:**` ("A lane's worktree is cut only from a `main` on which every item its part depends on … is `closed`").

Deferred records meeting the plan (directory `.claude/tools/` and `.claude/tools/lib/`): F3-D1 and F3-D2, both touching `.claude/tools/install.mjs`, `.claude/tools/lib/install.mjs`.

### Task 1: The depends field and local dependency check

**Files:**
- Modify: `.claude/tools/lib/backlog-parse.mjs`, `.claude/tools/lib/backlog-rules.mjs`
- Test: `.claude/tools/tests/backlog-parse.test.mjs`, `.claude/tools/tests/backlog-rules.test.mjs`

**Interfaces:**
- Consumes: `parseItem`, `checkItems` as in Context.
- Produces: `meta.depends` (array of strings) accepted as an inline list (error `depends must be an inline list, e.g. [F2, agent-world:S90]` otherwise); finding `unknown-dependency` (error) for a `depends` entry with no colon that names no item; finding `self-dependency` (error) for an item depending on itself. Entries with a colon are left to Task 2.

- [ ] **Step 1: Write failing tests** — parse: `depends: [F2, agent-world:S90]` → `['F2','agent-world:S90']`, `depends: F2` → the list error; rules: unknown local id → `unknown-dependency`; known id → no finding; self → `self-dependency`; a colon entry → no Task 1 finding.
- [ ] **Step 2: Run `node --test .claude/tools/tests/backlog-parse.test.mjs .claude/tools/tests/backlog-rules.test.mjs`, see them fail.**
- [ ] **Step 3: Implement** (treat `depends` like `tests` in the list loop; add the rule loop in `checkItems`).
- [ ] **Step 4: Run the full check from Global Constraints; exit 0.**
- [ ] **Step 5: Commit** — `F4: depends frontmatter list and local dependency check`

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

### Task 3: Document the depends field and repo:id references

**Files:**
- Modify: `CLAUDE.md`
- Test: none (the full check runs)

**Interfaces:**
- Consumes: the field and findings from Tasks 1 and 2.
- Produces: one CLAUDE.md bullet: dependencies go in `depends: [F2, repo:ID]`; evidence may cite `repo:ID`; a sibling resolves at `../<repo>` beside the main checkout; absent → `xref-unchecked` warning, present without the id → `xref-unknown` error.

- [ ] **Step 1: Add the bullet after the Backlog line.**
- [ ] **Step 2: Run the full check from Global Constraints; exit 0.**
- [ ] **Step 3: Commit** — `F4: document depends and repo:id references`
