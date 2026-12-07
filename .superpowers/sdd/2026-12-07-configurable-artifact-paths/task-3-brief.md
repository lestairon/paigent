### Task 3: Tool readers use the configured paths

**Files:**
- Modify: `.claude/tools/lib/check-record.mjs` (`inScope(path, ledger = DEFAULT_PATHS.ledger)`; its callers pass `artifactPaths(root).ledger`), `.claude/tools/check-record.mjs`, `.claude/tools/lib/task-commits.mjs` (`excludes(paths)` builds the regexes from plans and ledger's first segment; `EXCL` stays as `excludes(DEFAULT_PATHS)`), `.claude/tools/lib/view-paths.mjs` (`allowedTop(paths)` adds the configured roots' top segments to today's list; `ALLOWED_TOP` unchanged), `.claude/tools/context-pack.mjs`, `.claude/tools/lib/deferred-backfill.mjs`, `.claude/tools/deferred-backfill.mjs`, `.claude/tools/backlog-view/routes.mjs`, `.claude/tools/backlog-view/snapshot.mjs`, `.claude/tools/sdd/workspace.ts`, and any caller of `EXCL`/`ALLOWED_TOP` that has a root
- Test: `.claude/tools/tests/artifact-paths-tools.test.mjs` (new)

**Interfaces:**
- Consumes: Task 1 `artifactPaths`, `DEFAULT_PATHS`; Task 2 `previousCopyPath(..., ledger)`.
- Produces: every tool reader resolves the ledger (and plans, where it reads plans) from the root it already has; the backlog-view snapshot carries `paths` per root.

- [ ] **Step 1: Tests first (red).** In one test file, each against a temp repo with `.claude/paths.json` `{ "plans": "work/plans", "ledger": "work/ledgers" }`: `inScope('work/ledgers/x/a.md', 'work/ledgers')` false and `'.superpowers/sdd/x'` true; `excludes` drops `work/plans/p.md`; `allowedTop` includes `work/`; `context-pack.mjs --item` writes `work/ledgers/context-packs/<id>.md` and reads a sibling's `work/ledgers/<stem>/progress.md`; `workspace.ts` creates `work/ledgers/<stem>/plan-path`; the deferred-backfill lib names `work/ledgers/<dir>/progress.md`; the backlog-view snapshot finds a ledger by `plan-path` under `work/ledgers`.
- [ ] **Step 2: Implement.** Existing tests keep their expected values. Run all tool tests: green.
- [ ] **Step 3: Full check.**
- [ ] **Step 4: Commit** `feat(F40): tool readers use the configured paths`

