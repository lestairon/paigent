as of 02e1b95
- LOCK — .claude/tools/lib/install.mjs:10 — exported const '.claude/framework.lock.json'
- safePath / isProtected — .claude/tools/lib/install.mjs:14,19 — exported; non-.claude/ paths are protected
- resolveCommit(source, ref) — .claude/tools/lib/install.mjs:25 — full 40-hex sha via rev-parse ref^{commit}
- readAt(source, commit, path) — .claude/tools/lib/install.mjs:29 — Buffer from git show
- frameworkFiles(source, commit) — .claude/tools/lib/install.mjs:34 — sorted repo-relative paths ('.claude/...') from manifest at commit
- planInstall({mode, target, files, contents, oldLock, force}) — .claude/tools/lib/install.mjs:49 — contents is plain object path->Buffer; returns {writes, deletes, conflicts}; identical files omitted from writes
