### Task 1: Repository and workspace scripts

**Files:**
- Create: `.claude/tools/sdd/repo.ts`
- Create: `.claude/tools/sdd/workspace.ts`
- Test: `.claude/tools/tests/sdd-workspace.test.mjs`

**Interfaces:**
- Consumes: `git` on PATH.
- Produces: `repo.ts` exports `repoRoot(cwd: string, withCommit: boolean): string` (throws an error carrying the upstream two-line message and exit code 2). `workspace.ts` exports `workspaceFor(cwd: string, plan: string): string` and runs as a CLI `node .claude/tools/sdd/workspace.ts [-C DIR] PLAN_FILE` (prints the absolute workspace path) only when it is the entry module (compare `import.meta.filename` with `process.argv[1]` resolved). Shared `-C` parsing may live in `repo.ts` as an exported helper.

- [ ] **Step 1: Write failing tests** in `sdd-workspace.test.mjs`, each in a fresh `git init` temp dir (removed in `after`): prints `<root>/.superpowers/sdd/<slug>` and writes `plan-path` holding the repo-relative path plus newline; a plan outside the repo gets an absolute marker; a second plan with the same basename in another directory gets `<slug>-<parent>`, a third `<slug>-<parent>-2`; a marker-less existing directory is adopted; `.gitignore` is `*\n` when absent and an existing `.gitignore` with other content is left byte-identical; `-C <dir>` works from another cwd; usage error, bad `-C`, missing plan and a non-repo cwd exit 2.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/sdd-workspace.test.mjs` and see it fail.
- [ ] **Step 3: Implement** `repo.ts` and `workspace.ts` with `execFileSync('git', …)`, `fs.realpathSync` for physical paths, no casts, no `any`.
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): own sdd workspace and repo scripts in TypeScript`

