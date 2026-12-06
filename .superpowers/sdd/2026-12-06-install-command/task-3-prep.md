as of 4d1bf64
- CLI usage — .claude/tools/install.mjs:8 — 'install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]' / 'install.mjs sync <target> [--ref <ref>]'
- lock — .claude/framework.lock.json in target — {source, ref, commit, files}; sync takes source from it
- init output — .claude/tools/install.mjs — prints hook command lines for session-digest.sh, read-log.sh, guard-write-scope.sh; settings.json untouched
