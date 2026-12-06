as of 76b420a
- test file — .claude/tools/tests/toy-example.test.mjs:13 — one test; hard-coded cmds array (lines 20-30) run via spawnSync with cwd = temp copy t
- REPO — .claude/tools/tests/toy-example.test.mjs:9 — worktree root; TOY = REPO/examples/toy
- toy copy — test copies TOY to <mkdtemp>/toy; settings.json byte-compare and three-hook regex assertions follow the loop
- toy item — examples/toy/.claude/backlog/items/T1-slugify-trims-dashes.md — id T1, status planned
- preflight needs in toy — examples/toy/.claude/rules/guarded-scope.md, docs/superpowers/{plans,specs}/.gitkeep, .claude/tools/tests/.gitkeep
