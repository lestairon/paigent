### Task 1: OpenCode prompt fragments

**Files:**
- Create: `.claude/adapters/opencode/fragments/planner.md`, `.claude/adapters/opencode/fragments/implementer.md`, `.claude/adapters/opencode/fragments/reviewer.md`, `.claude/adapters/opencode/fragments/saboteur.md`
- Modify: `.claude/framework.json` (add `"adapters/"` to `include`)
- Test: `.claude/tools/tests/opencode-fragments-text.test.mjs` (create)

**Interfaces:**
- Consumes: `HARNESS_SYNTAX`, `harnessSyntaxHits` from `.claude/tools/lib/harness-fragment.mjs`; the claude-code fragments in `.claude/agents/*.md` (Context).
- Produces: four fragment files. Each is the text that goes *between* the `harness:opencode` markers, with no marker lines of its own. Task 4 reads them by role name.

- [ ] **Step 1: Write the failing test** `opencode-fragments-text.test.mjs`:
  - each of the four files exists;
  - its trimmed text starts `**Working in scripts.**`;
  - `harnessSyntaxHits` over its lines is `[]` (no REPL, `Poll`, `tools.`, `$`-tag, `.nothrow()`, `.timeout(`, `preview(`, `Promise.allSettled`, `(dispatched #`, `mcp__`);
  - it contains no `<!-- harness:` marker;
  - implementer, reviewer and saboteur contain `**No idle past the cache.**` and `EXIT=`;
  - the reviewer's contains `scratchpad directory`;
  - the planner's says it has no shell, and names the graph tools only in the OpenCode spelling (`codebase-memory-mcp_search_graph`);
  - `.claude/framework.json` `include` contains `adapters/`.

  Run `node --test .claude/tools/tests/opencode-fragments-text.test.mjs` and confirm it fails because the files are missing.
- [ ] **Step 2: Write the four fragments.** Each fragment carries the same duties as its claude-code fragment, written as plain tool use. It drops nothing a claude-code fragment requires.
  - "**Working in scripts.**": you act with one tool call at a time. Independent reads and searches go out as several tool calls in one message, and you come back only when a result changes the next step.
  - **Batch reads.** Keep each role's own list.
  - **Fail loudly.** Search with the grep and glob tools, never `grep`, `rg` or `find` through the shell. Check every result; an empty result is "no match" only once you have checked it is not an error. Do not pipe a command into `tail` or `head`. Never write a shell script file and then run it.
  - **Big output stays out.** Redirect to a scratchpad or ledger file and return a summary; read file slices with offset and limit.
  - **No idle past the cache.** Implementer, reviewer and saboteur only. Run a long command as `{ <cmd>; } > <file> 2>&1; e=$?; echo EXIT=$e >> <file>; exit $e` with the shell tool's timeout. The command has ended only when the file's last line is `EXIT=<n>`, and only `EXIT=0` passes. Each role keeps its own closing sentence (Context). The saboteur keeps one mutant per tool call.
  - The planner has no shell. It names `codebase-memory-mcp_search_graph`, `codebase-memory-mcp_index_status` and the fff tools as `fff_grep`, `fff_find_files` and `fff_multi_grep`.

  Add `"adapters/"` to `.claude/framework.json` `include`. Run the Step 1 test (pass), then `node --test .claude/tools/tests/shipped-generic.test.mjs`, which now scans the adapters (pass).
- [ ] **Step 3: Run the full check** (Global Constraints). It must exit 0.
- [ ] **Step 4: Commit** with message `feat(F43): OpenCode prompt fragments for the four roles; manifest ships .claude/adapters/`.

