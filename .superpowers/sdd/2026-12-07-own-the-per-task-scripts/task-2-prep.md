as of 2c91301
- parseDirFlag — .claude/tools/sdd/repo.ts:41 — (args: string[], cwd: string) => {cwd, rest}; handles leading -C DIR, throws SddError code 2
- SddError — .claude/tools/sdd/repo.ts:6 — Error subclass with numeric .code
- runMain — .claude/tools/sdd/repo.ts:52 — runs main(), prints SddError message to stderr and exits with its code
- repoRoot — .claude/tools/sdd/repo.ts:23 — (cwd, withCommit) => toplevel string
- workspaceFor — .claude/tools/sdd/workspace.ts:7 — (cwd, plan) => absolute physical workspace dir, creates plan-path and .gitignore
- entry guard — .claude/tools/sdd/workspace.ts:last line — resolve(process.argv[1]) === import.meta.filename
- imports use the .ts extension ('./repo.ts')
