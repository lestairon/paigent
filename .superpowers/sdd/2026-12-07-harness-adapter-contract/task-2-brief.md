### Task 2: Agents' Working-in-scripts blocks become Claude Code fragments

**Files:**
- Modify: `.claude/agents/planner.md`, `.claude/agents/reviewer.md`, `.claude/agents/implementer.md`, `.claude/agents/saboteur.md`
- Modify: `.claude/tools/tests/graph-optional-text.test.mjs`
- Test: `.claude/tools/tests/harness-neutral-text.test.mjs`

**Interfaces:**
- Consumes: `fragmentMarkers`, `splitPrompt`, `sharedLines`, `harnessSyntaxHits` (Task 1).
- Produces: each shipped agent holds exactly one `claude-code` fragment (its "Working in scripts" block) and shared text with no harness tool syntax; the test file Task 3's doc names.

- [ ] **Step 1: Write the failing test.** Create `.claude/tools/tests/harness-neutral-text.test.mjs` (repo root from `new URL('../../../', import.meta.url)`):
  - For every `.md` in `.claude/agents/` (readdir, sorted; assert at least the four roles): `splitPrompt(text).errors` is `[]`; `fragments` is exactly one, harness `claude-code`; its text, trimmed, starts with `**Working in scripts.**` and includes `REPL tool`; the line before the begin marker and the line after the end marker are empty; `harnessSyntaxHits(sharedLines(text))` deep-equals `[]` (on failure the message lists file, line and pattern).
  - No shared line of any agent starts with `**Working in scripts.**` (the block moved, not copied).
  - Every `.md` in `.claude/skills/step/templates/`: `harnessSyntaxHits(sharedLines(text))` is `[]`.
  - Anchors: the implementer, reviewer and saboteur fragments include `**No idle past the cache.**`; the implementer's shared text includes `in the braced form of **No idle past the cache.**`; the reviewer's shared text includes `under "Working in scripts"`.
  - New neutral wording present and old gone: the planner's `**Graph first.**` paragraph includes ``the fff server's `grep`, `multi_grep` and `find_files` when it is configured, else Grep and Glob``; the reviewer's includes `text search (Grep and Glob)`; the reviewer's `**The check.**` paragraph includes `pass the line as one quoted argument` and not ``value of `$` ``.
- [ ] **Step 2: Run it and see it fail.** `node --test .claude/tools/tests/harness-neutral-text.test.mjs` fails: no agent has a fragment, and planner 33, reviewer 31 and 43 hit.
- [ ] **Step 3: Fence the four blocks.** In each agent, insert the begin marker line and a blank line directly before the `**Working in scripts.**` line, and a blank line and the end marker line directly after the block's last bullet, so the file reads `<blank>`, `<!-- harness:claude-code begin -->`, `<blank>`, block, `<blank>`, `<!-- harness:claude-code end -->`, `<blank>`, then the next paragraph. Blocks: planner 37-40, reviewer 35-39, implementer 22-26, saboteur 20-24. Do not change a character inside the blocks.
- [ ] **Step 4: Neutral wording, three edits, nothing else outside the blocks.**
  - planner `**Graph first.**`: replace ``(`tools.mcp__fff__grep`, `tools.mcp__fff__multi_grep`, `tools.mcp__fff__find_files`, `tools.Grep`, `tools.Glob`)`` with ``(the fff server's `grep`, `multi_grep` and `find_files` when it is configured, else Grep and Glob)``.
  - reviewer `**Graph first.**`: replace ``(`tools.Grep`, `tools.Glob`)`` with `(Grep and Glob)`.
  - reviewer `**The check.**`: replace ``(in a script, pass the line as a `${}` value of `$`, which quotes it)`` with `(pass the line as one quoted argument, so the shell does not split it)`.
- [ ] **Step 5: Re-pin F41's Graph first test.** In `.claude/tools/tests/graph-optional-text.test.mjs` line 50 replace `'tools.Grep', 'tools.Glob'` with `'Grep', 'Glob'`; line 53 becomes ``assert.ok(graphFirst('.claude/agents/planner.md').includes('`multi_grep`'), 'planner fff')`` and add after it `for (const p of ['.claude/agents/planner.md', '.claude/agents/reviewer.md']) assert.ok(!graphFirst(p).includes('tools.'), p + ': REPL tool names')`.
- [ ] **Step 6: Run the tests and the full check.** `node --test .claude/tools/tests/harness-neutral-text.test.mjs .claude/tools/tests/graph-optional-text.test.mjs` passes; then the full check exits 0 (the other agent text tests, `check-record-text`, `rules-text`, `step-read-ahead-text`, `artifact-paths-text`, still pass).
- [ ] **Step 7: Commit.** `git add .claude/agents/planner.md .claude/agents/reviewer.md .claude/agents/implementer.md .claude/agents/saboteur.md .claude/tools/tests/harness-neutral-text.test.mjs .claude/tools/tests/graph-optional-text.test.mjs && git commit -m "feat(F42): agents' Working-in-scripts blocks become claude-code fragments; shared text is harness-neutral"`

