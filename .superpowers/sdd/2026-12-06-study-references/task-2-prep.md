as of 143009e
- tokens — scripts/lib/study-refs.mjs:107 — tokens(text, path, leave=[]) -> [{line (1-based), col (0-based), id, cls, word}]; path repo-relative, .md only is prose
- rewrite — scripts/lib/study-refs.mjs:136 — rewrite(text, path, leave=[]) -> {text, changes:[{line, old, new}]} sorted by line; split/join on '\n' only
- PREFIX — scripts/lib/study-refs.mjs:11 — 'agent-world:'
- NOT_ITEMS — scripts/lib/study-refs.mjs:12 — ['S95','S96','S97','S98','S99']
- METRIC_DIRS / METRIC_IDS — scripts/lib/study-refs.mjs:13 and :18 — three economy dirs with trailing '/'; ['S1','S3','S5']
- leave match — scripts/lib/study-refs.mjs — entry.file === path && entry.line === line && entry.token === id (line a number)
- test import path — .claude/tools/tests/study-refs.test.mjs:3 — '../../../scripts/lib/study-refs.mjs'
