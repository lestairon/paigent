### Task 1: Classifier and rewrite library

**Files:**
- Create: `scripts/lib/study-refs.mjs`
- Test: `.claude/tools/tests/study-refs.test.mjs`

**Interfaces:**
- Consumes: nothing (pure).
- Produces: `tokens(text, path, leave) → [{ line, col, id, cls, word }]`, classes checked in this order, first match wins: prefixed > not-prose > code/link/quote > listed > not-item > metric > path > reference; with `cls` one of `prefixed`, `reference`, `not-prose`, `code`, `link`, `quote`, `path`, `not-item`, `metric`, `listed`; `rewrite(text, path, leave) → { text, changes: [{ line, old, new }] }` inserting `agent-world:` before each `reference`; constants `NOT_ITEMS` (`S95…S99`), `METRIC_DIRS`, `METRIC_IDS`. `leave` is the parsed `study-refs-leave.json` array of `{ file, line, token, reason }`.

- [ ] **Step 1: Write failing tests** in `.claude/tools/tests/study-refs.test.mjs`, one per class, using the real lines in Context: range ends (`S29-S31` → both prefixed; `S26 to S32` → both), list, `pre-S24` reference, `pane-S19.txt` and the `.claude/backlog/items/S32-…md` code span left, `S23-D1` → `agent-world:S23-D1`, heading rewritten, fenced block and `/step S26` code span left, blockquote left, link target left, `S5` in an economy-levers path → `metric` but in `speculation-and-lanes/design.md` → reference, `S13` in economy-levers → reference, `S99` → `not-item`, a `.csv`/`.mjs` path → every token `not-prose`, a leave entry → `listed`; `rewrite(rewrite(x).text).changes` is empty; each change's new line with `agent-world:` (before `S\d`) removed equals its old line.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/study-refs.test.mjs`; expect failures.
- [ ] **Step 3: Implement** `scripts/lib/study-refs.mjs` per rulings (a), (b), (c) and the leave-bare ruling; no IO, no agent-world lookup.
- [ ] **Step 4: Run** the test file, then the full check; both exit 0.
- [ ] **Step 5: Commit** `F34: study-refs classifier and rewrite library` with the trailer line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

