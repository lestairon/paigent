# Task 5 report (d16ca6b)

## Baseline (Step 1), unchanged after Step 3
```
- ✗ CLAUDE.md: missing-path — `.claude/tools/{backlog-check,backlog-write,validate-plan}.mjs` does not exist
- ✗ CLAUDE.md: missing-path — `.claude/framework.lock.json` does not exist
- ✗ CLAUDE.md: missing-path — `.claude/rules/guarded-scope.md` does not exist
- ✗ .claude/skills/step/SKILL.md: missing-path — `.claude/rules/guarded-scope.md` does not exist
- ✗ .claude/agents/implementer.md: missing-path — `.claude/rules/guarded-scope.md` does not exist
- ✗ .claude/agents/planner.md: missing-path — `.claude/rules/guarded-scope.md` does not exist
- ✗ .claude/agents/reviewer.md: missing-path — `.claude/rules/guarded-scope.md` does not exist
```

## Work
- preflight-rules.mjs: relocate(p, exists, paths) maps default-root paths onto configured ones; used by missingPaths and ruleFindings.
- preflight.mjs: paths: artifactPaths(root), DEFAULT_PATHS on error.
- preflight.test.mjs: one new test (configured paths no finding; omitted paths unchanged; configured dir absent still a finding).
- Full check: task-5-check-1.log EXIT=0, 1459 tool tests pass; record written.

## Summary
did: checkConfig takes optional paths; missingPaths skips and ruleFindings accepts a path/glob under a default artifact root when that root is configured elsewhere and the configured dir exists; preflight.mjs passes artifactPaths(root) (defaults on a config error)
found: none beyond the plan; baseline preflight has 7 findings (guarded-scope.md, framework.lock.json, brace path), all pre-existing
differs: tests and implementation in one pass after a red run of the new test (red exit 1 seen)
open: none
safe: none
