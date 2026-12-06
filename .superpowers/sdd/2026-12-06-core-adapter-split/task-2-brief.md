### Task 2: Core tests in .claude/core/tests/, passing alone

**Files:**
- Create: `.claude/core/tests/core-isolation.test.mjs`
- Modify: the 28 core tests listed in Context (`git mv` to `.claude/core/tests/`, imports back to `../lib/…`); `.claude/core/tests/ledger-blocks.test.mjs` (keep the view-ledger half); `.claude/tools/tests/ledger-measures.test.mjs` (gains the ledger-measures half); `.claude/tools/tests/fixtures/ledgers/` → `.claude/core/tests/fixtures/ledgers/`; `CLAUDE.md` (Tests line names both globs; one line saying core is `.claude/core/`, adapter is hooks/agents/skills/tools, and the old CLI paths are shims)
- Test: `.claude/core/tests/core-isolation.test.mjs`, `.claude/core/tests/ledger-blocks.test.mjs`, `.claude/tools/tests/ledger-measures.test.mjs`

**Interfaces:**
- Consumes: Task 1's `.claude/core/`.
- Produces: `node --test '.claude/core/tests/*.test.mjs'`, self-contained; `core-isolation.test.mjs` asserting every relative import (`from '…'`, `import '…'`) and every `new URL('…', import.meta.url)` in `.claude/core/**/*.mjs` resolves inside `.claude/core/`.

- [ ] **Step 1: Write `core-isolation.test.mjs`** walking `.claude/core/` (skip `tests/fixtures/`), resolving each relative specifier against the file, failing with the file and specifier when it leaves `.claude/core/`. Plant an outside import in a scratch core file, see it fail, remove it.
- [ ] **Step 2: Move the tests** with `git mv`, restore `../lib/` imports, split the ledger-blocks cross-file case, move the ledgers fixtures (grep `fixtures/ledgers` in `.claude/tools/tests/` first).
- [ ] **Step 3: Prove "alone".** Copy only `.claude/core/` to a temp dir (`mkdtempSync`) as `<tmp>/.claude/core/` and run `node --test '<tmp>/.claude/core/tests/*.test.mjs'`: it passes. Record the command and count in the report.
- [ ] **Step 4: CLAUDE.md** as in Files.
- [ ] **Step 5: Verify.** Full check passes; the total test count over both globs equals Task 1's plus the isolation test and the split case.
- [ ] **Step 6: Commit** `F23: core tests in .claude/core/tests/, pass alone; isolation test`.
