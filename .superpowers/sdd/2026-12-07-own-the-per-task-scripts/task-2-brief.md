### Task 2: Task-brief script

**Files:**
- Create: `.claude/tools/sdd/task-brief.ts`
- Test: `.claude/tools/tests/sdd-task-brief.test.mjs`

**Interfaces:**
- Consumes: `workspaceFor` and `-C` parsing from Task 1; `planTasks` from `.claude/core/lib/plan-rules.mjs`.
- Produces: `node .claude/tools/sdd/task-brief.ts [-C DIR] PLAN_FILE TASK_NUMBER [OUTFILE]`; default out `<workspace>/task-<N>-brief.md`; prints `wrote <out>: <n> lines`.

- [ ] **Step 1: Write failing tests**: a three-task plan yields task 2's text exactly (heading through the line before `### Task 3`), a `#### ` sub-heading stays inside, a `### Task 9:` inside a `~~~` fence is not a boundary, the last task runs to end of file (or the next `## `/`### ` section), `Task 1` never matches `Task 10`; explicit OUTFILE is honoured; missing task exits 3 with the upstream message and leaves no file; usage and missing plan exit 2.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/sdd-task-brief.test.mjs` and see it fail.
- [ ] **Step 3: Implement** with `planTasks`; validate TASK_NUMBER as a positive integer (otherwise exit 2).
- [ ] **Step 4: Run the test**, then the full check.
- [ ] **Step 5: Commit** — `feat(F39): own task-brief script in TypeScript`

