### Task 2: README and quickstart list codebase-memory as recommended

**Apart:** user-facing docs, a different kind from Task 1's pipeline prompts; a reviewer can reject the wording of one and approve the other.

**Files:**
- Modify: `README.md` (lines 48, 62, 66)
- Modify: `docs/quickstart.md` (lines 13-14, 55-57, 89)
- Test: `.claude/tools/tests/graph-optional-text.test.mjs` (append)

**Interfaces:**
- Consumes: the section 0 behaviour Task 1 wrote (warn, recommend, go on).
- Produces: nothing other tasks read.

- [ ] **Step 1: Append the failing tests** to `.claude/tools/tests/graph-optional-text.test.mjs`:

~~~js
test('README lists codebase-memory as recommended, not required', () => {
  const readme = read('README.md')
  const t = flat(readme)
  assert.ok(!t.includes('stops when the project is not indexed'), 'old prerequisite')
  assert.ok(!t.includes('Tied to Claude Code and one add-on'), 'old limit')
  const pre = readme.split('\n').find((l) => l.startsWith('- **Prerequisites for `/step`**'))
  assert.ok(pre, 'prerequisites line')
  for (const w of ['codebase-memory', 'recommended, not required', 'text search']) assert.ok(pre.includes(w), w)
  assert.ok(t.includes('**Tied to Claude Code.**'), 'new limit')
})

test('quickstart makes indexing recommended and says /step goes on without it', () => {
  const t = flat(read('docs/quickstart.md'))
  assert.ok(!t.includes('stops when the project it works in is not indexed'), 'old prerequisite')
  assert.ok(!t.includes('and stops if it is not indexed'), 'old step 2')
  assert.ok(!t.includes('`/step` says the project is not indexed:'), 'old troubleshooting line')
  for (const w of ['recommended, not required', 'Recommended: index the toy', 'goes on', '`/step` says `graph: absent`:']) assert.ok(t.includes(w), w)
})
~~~

- [ ] **Step 2: Run it and see the two new tests fail.** `node --test .claude/tools/tests/graph-optional-text.test.mjs`

- [ ] **Step 3: Edit README.md.** Line 48 becomes:

~~~text
- **Prerequisites for `/step`**: Claude Code, signed in. Node.js 22.18 or later (type stripping on by default, so Node runs the `.ts` scripts of `/step` directly) and git are needed for the tools. The codebase-memory MCP server is recommended, not required: with no index of the project, `/step` warns, recommends indexing and goes on, and the planner and reviewer use text search instead.
~~~
In line 62 change `needs a live Claude Code session with the MCP server,` to `needs a live Claude Code session,`. Line 66 becomes:

~~~text
- **Tied to Claude Code.** The adapter assumes Claude Code. The codebase-memory MCP server is recommended, not required; what going without it costs in plan quality and tokens is not measured.
~~~

- [ ] **Step 4: Edit docs/quickstart.md.** Lines 13-14 become:

~~~text
- **The codebase-memory MCP server** (recommended, not required) configured in Claude Code (its
  tools are named `mcp__codebase-memory-mcp__*`). Without an index of the project, `/step` warns and goes on with text search.
~~~
Lines 55-57 become:

~~~text
2. Recommended: index the toy with the codebase-memory MCP: ask Claude to index this repository
   (the `index_repository` tool). `/step` calls `index_status` for the project, named by its
   absolute path with slashes turned into dashes; with no index it warns, recommends indexing and
   goes on, and its planner and reviewer use text search.
~~~
Line 89 (troubleshooting) becomes:

~~~text
- `/step` says `graph: absent`: it goes on with text search. To use the graph (recommended), do step 2 of section 2 again, from the toy's root, and run `/step` again.
~~~
Leave the sh fence untouched.

- [ ] **Step 5: Run the test and the full check.** `node --test .claude/tools/tests/graph-optional-text.test.mjs` passes; the full check exits 0 (readme, step-own-scripts-text and toy-example tests included).

- [ ] **Step 6: Commit.** `git add README.md docs/quickstart.md .claude/tools/tests/graph-optional-text.test.mjs && git commit -m "docs(F41): codebase-memory is recommended, not required"`
