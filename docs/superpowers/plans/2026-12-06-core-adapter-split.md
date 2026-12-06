# Core Adapter Split Implementation Plan

For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans

**Goal:** The core (unit schema, backlog checker and writer, validators) sits in `.claude/core/`, apart from the Claude Code adapter (hooks in `.claude/hooks/`, agent definitions in `.claude/agents/`, the /step skill in `.claude/skills/`, and the adapter tools left in `.claude/tools/`), and `node --test '.claude/core/tests/*.test.mjs'` passes alone (the item's Done when).
**Architecture:** The core set is the import closure of the three core CLIs (`backlog-check.mjs`, `backlog-write.mjs`, `validate-plan.mjs`): 32 files, moved with `git mv` from `.claude/tools/` to `.claude/core/` keeping their relative layout (`.claude/core/<cli>.mjs`, `.claude/core/lib/<lib>.mjs`). The old CLI paths stay as one-line forwarding shims, so every caller (settings.json, SKILL.md, agents, hooks, CLAUDE.md, agent-world's install) keeps working unchanged. Adapter files that import core libs are repointed to `../../core/lib/…` (or `../core/lib/…`). Core imports nothing outside `.claude/core/`; a new test enforces it. Core tests move to `.claude/core/tests/`.
**Tech Stack:** Node ESM, `node:test`, `node:assert/strict`; no dependencies, no cargo.
**Spec:** docs/research-plan.md
**Backlog item:** F23 (F21 › F23)

## Owner decisions
- 2026-12-06 — owner — proceed although the dependency agent-world:S92 ("Run on the pinned framework install") is still planned; it is a note in this plan, not a gate (item F23 `## Decisions`). See "S92 note" in Context.
- 2026-12-06 — ruling (planner) — planned whole, no split: moving core files and repointing their importers must land in one merge or `main` breaks, so the parts cannot merge or be judged apart; no economy code; no outside work needs one part first.
- 2026-12-06 — ruling (planner) — the adapter does not move. Claude Code finds agents and skills only at `.claude/agents/` and `.claude/skills/`, and hooks are wired by path in `settings.json`; those folders are already separate from the core once it leaves `.claude/tools/`. Tools that read Claude Code transcripts, panes, settings or run hooks (step-measures, spawn-wait, read-log, preflight, run-marker, step-resume, context-pack, backlog-view, close-measures, install, check-record, cargo/paid gates) stay in `.claude/tools/` as adapter. Why: "separate folders" holds and no hook line or agent path changes. Cost if wrong: a later step moves `.claude/tools/` to an adapter folder name; the shims make that one more forward.
- 2026-12-06 — ruling (planner) — "unit schema" is read as the backlog item format (frontmatter keys, statuses, sections) held by `lib/backlog-parse.mjs` and `lib/backlog-rules.mjs`, both in the closure. `backlog-view/schema.json` and `lib/view-schema.mjs` are view display data and stay adapter. Cost if wrong: one more `git mv` in a later step.
- 2026-12-06 — ruling (planner) — the ledger readers `ledger-blocks`, `ledger-derive`, `ledger-rebuild`, `review-passes`, `view-ledger` join core because `backlog-write` imports them (`backlog-write-ledger` → `ledger-blocks`; `ledger-rebuild` → `ledger-derive` → `review-passes`, `view-ledger`). Why: core must import nothing outside itself. Cost if wrong: F24 may thin them.
- 2026-12-06 — ruling (planner) — callers keep the old CLI paths (`.claude/tools/backlog-check.mjs` etc., now shims) in this step; no SKILL.md, agent, settings.json or hook text changes. Why: the session running `/step F23` loaded main's SKILL.md and runs close-out on `main` after the merge, so those paths must still work; agent-world's installed copy and its permission lines also name them. Cost if wrong: a later step (F24 or after S92) repoints callers and drops the shims.

## Global Constraints
- Builds no Rust: no cargo. Full check before each commit, from the worktree root, must exit 0, fast parts first: `node .claude/tools/backlog-check.mjs --check && node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-core-adapter-split.md && node --test '.claude/core/tests/*.test.mjs' && node --test '.claude/tools/tests/*.test.mjs'`. In Task 1 `.claude/core/tests/` does not exist yet: drop that one command there; from Task 2 on it is required.
- Preflight names two missing paths, `.claude/rules/prompts.md` and `.claude/rules/pure-crates.md`: agent-world rules that cannot touch this step; no persona or cap rise. `.claude/framework.lock.json` is absent by design.
- Move with `git mv` so history follows. Do not change any moved file's content except relative import paths; no behaviour change.
- A shim is exactly `import '../core/<name>.mjs'` (each core CLI runs `process.exitCode = main(...)` at top level, so importing it runs it with the same `process.argv`). The core CLIs compute the repo root as `join(dirname(fileURLToPath(import.meta.url)), '..', '..')`; from `.claude/core/` that is still the repo root, so do not change it.
- No file under `.claude/core/` may import a path outside `.claude/core/` (relative imports only, resolved). Adapter importing core is fine.
- Do not edit item files, `.claude/backlog.md`, settings.json, SKILL.md or agent text.

## Review Focus
- The core set equals the import closure listed in Context (32 files); nothing in `.claude/core/` imports outside it, and the isolation test would fail if it did (the implementer shows a red run with a planted import, then removes it).
- The three shims run the CLI with unchanged exit codes and output: `node .claude/tools/backlog-check.mjs --check` and `--summary`, `node .claude/tools/validate-plan.mjs <plan>`, and `node .claude/tools/backlog-write.mjs --root <dir> …` from the existing CLI tests that stay in `.claude/tools/tests/` and spawn the old paths.
- Close-out after merge: the old CLI paths every caller names still work on `main` (this is what keeps `/step F23`'s own close-out and agent-world's installed references working).
- `.claude/framework.json` includes `core/` and excludes `core/tests/`; install init/sync tests still pass; `session-digest.test.mjs` copies `.claude/core/` beside `.claude/tools/` so the hook's shim resolves.
- `node --test '.claude/core/tests/*.test.mjs'` passes with `.claude/tools/` absent (the implementer proves it once in a temp copy holding only `.claude/core/`).

## Deferred records
- F34-D2 — left — a dead variable in `.claude/tools/tests/study-refs.test.mjs`, which this step does not edit; it meets only by sharing the tests directory

### Context
Item F23 Scope: "Done when: The core (unit schema, backlog checker and writer, validators) and the adapter (hooks, agent definitions, the /step skill) sit in separate folders, and the core's tests pass alone". Spec row B1 (docs/research-plan.md, Release (B)) says the same; B2 (F24, next, depends on F23): "No Rust or economy-ledger rules remain in the core. A secrets scan of the history is clean". So `lib/cargo-gate.mjs`, `lib/paid-run.mjs` and their hooks stay in `.claude/tools/` and `.claude/hooks/`: F24 removes them.

**Core set** (import closure from the three CLIs, computed by grep of `import … from './…'` lines; no dynamic imports exist in `.claude/tools/`): `backlog-check.mjs`, `backlog-write.mjs`, `validate-plan.mjs`, and `lib/` `backlog-facts`, `backlog-index`, `backlog-load`, `backlog-order`, `backlog-parse`, `backlog-render`, `backlog-rules`, `backlog-write-check`, `backlog-write-deferred`, `backlog-write-item`, `backlog-write-ledger-init`, `backlog-write-ledger`, `backlog-write-path`, `backlog-write-sections`, `backlog-xref`, `deferred-match`, `deferred-records`, `deferred-rules`, `ledger-blocks`, `ledger-derive`, `ledger-rebuild`, `plan-deferred`, `plan-rules`, `plan-trace`, `review-passes`, `rule-scope`, `spec-rules`, `split-rules`, `view-ledger` (all `.mjs`).

**Adapter files importing core libs** (repoint each import): `backlog-view/routes.mjs` (backlog-parse, plan-rules, split-rules, view-ledger); `backlog-view/snapshot.mjs` (backlog-load, plan-rules, view-ledger, split-rules, rule-scope); `context-pack.mjs` (backlog-load); `deferred-backfill.mjs` (backlog-load); `step-resume.mjs` (ledger-rebuild); `lib/context-pack.mjs` (plan-rules, split-rules, ledger-blocks, plan-deferred); `lib/ledger-measures.mjs` (ledger-blocks, view-ledger); `lib/resume-digest.mjs` (ledger-blocks, plan-rules); `lib/rules-pane.mjs` (plan-trace); `lib/spawn-wait.mjs`, `lib/step-quality.mjs`, `lib/unit-record.mjs` (ledger-blocks); `lib/view-deferred.mjs` (deferred-match); `lib/view-rules.mjs` (plan-rules, spec-rules); `lib/view-tree.mjs` (backlog-order). Tests in `.claude/tools/tests/` that import core libs directly (e.g. `backlog-write-ledger.test.mjs`, `rule-scope.test.mjs`, `spec-rules*.test.mjs`, `plan-trace-check.test.mjs`, `planner-checks-text.test.mjs` reading `../lib/<name>`, `rules-compat.test.mjs`, `backlog-load.test.mjs`, `backlog-xref.test.mjs`) are repointed too: grep `../lib/` in `.claude/tools/tests/` for every core lib name.

**Core tests that move** to `.claude/core/tests/` (they import only core files): `backlog-order`, `backlog-parse-backticks`, `backlog-parse`, `backlog-render-history`, `backlog-render-layers`, `backlog-render-order`, `backlog-render-split`, `backlog-render-warnings`, `backlog-render`, `backlog-rules-lanes`, `backlog-rules-split`, `backlog-rules`, `backlog-write-deferred`, `backlog-write-ledger-init`, `backlog-write`, `deferred-match`, `deferred-records`, `deferred-rules`, `ledger-blocks`, `ledger-derive`, `ledger-rebuild`, `plan-deferred`, `plan-tasks`, `plan-trace`, `review-passes`, `split-rules`, `view-ledger-compat`, `view-ledger` (`.test.mjs`). Exceptions found:
- `step-deferred-text.test.mjs` imports core but reads `../../skills/step/SKILL.md` and `../../agents/planner.md`: adapter text, stays in `.claude/tools/tests/` (repoint its core import).
- `ledger-blocks.test.mjs` last case reads adapter source:
~~~js
test('no second copy of the cost header regex in the readers', () => {
  for (const f of ['view-ledger', 'ledger-measures']) {
    const src = readFileSync(new URL(`../lib/${f}.mjs`, import.meta.url), 'utf8')
    assert.ok(!src.includes('tokens\\s*\\|\\s*duration'), f)
  }
})
~~~
  `ledger-measures` is adapter: keep the `view-ledger` half in core, and move the `ledger-measures` half to a test in `.claude/tools/tests/` (e.g. append to `ledger-measures.test.mjs`).
- `view-ledger-compat.test.mjs` reads `./fixtures/ledgers/<name>`: move `.claude/tools/tests/fixtures/ledgers/` to `.claude/core/tests/fixtures/ledgers/` if no tools test still uses it (grep `fixtures/ledgers` first; copy instead when one does).
- CLI tests (`backlog-cli*.test.mjs`, `backlog-load.test.mjs`, `backlog-xref.test.mjs`, `backlog-write-cli/gaps/rebuild/step.test.mjs`, `plan-apart.test.mjs`, `layer-labels-text.test.mjs`) spawn `.claude/tools/<cli>.mjs`: they stay in `.claude/tools/tests/` and so exercise the shims. Moving them is out of scope.

**Shim behaviour.** Each CLI ends with `process.exitCode = main()` (`backlog-check.mjs` 162 lines, `validate-plan.mjs` 166) or `process.exitCode = main(process.argv.slice(2))` (`backlog-write.mjs`, 450). Root: `backlog-check.mjs:29` `root: join(dirname(fileURLToPath(import.meta.url)), '..', '..')`; same at `backlog-write.mjs:273` and `validate-plan.mjs:31`.

**Callers of the old CLI paths** (unchanged by this step): `.claude/hooks/session-digest.sh:18` `TOOL="$HERE/../tools/backlog-check.mjs"`; `.claude/settings.json` allow lines `Bash(node .claude/tools/backlog-check.mjs:*)`, `Bash(node .claude/tools/validate-plan.mjs *)`; `.claude/skills/step/SKILL.md:32` `node ${CLAUDE_PROJECT_DIR}/.claude/tools/backlog-write.mjs --root <worktree> <op> …`; `.claude/rules/spec-rules.md:19`; CLAUDE.md:6; `lib/backlog-render.mjs:78,82` message "run node .claude/tools/backlog-check.mjs --check" (pinned by `backlog-render*.test.mjs`).

**session-digest test** (`.claude/tools/tests/session-digest.test.mjs:28-32`): builds a temp root with `mkdirSync(join(root, '.claude', 'tools'))`, `const tools = join(dirname(HOOK), '..', 'tools')`, `cpSync(tools, join(root, '.claude', 'tools'), { recursive: true })`. After the move the copied shim imports `../core/backlog-check.mjs`, so the test must also `cpSync` `.claude/core` to `join(root, '.claude', 'core')`.

**Install.** `.claude/framework.json` today:
~~~json
{ "include": ["tools/", "agents/", "skills/", "rules/spec-rules.md", "hooks/guard-write-scope.sh", "hooks/read-log.sh", "hooks/session-digest.sh"],
  "exclude": ["tools/tests/"] }
~~~
`lib/install.mjs:36-37` prefixes every entry with `.claude/`; the core must stay under `.claude/` to be installed. Add `"core/"` to include and `"core/tests/"` to exclude. `install-lib`/`install-cli` tests build their own manifests and do not read the real one.

**S92 note** (the dependency kept as a note, owner 2026-12-06). agent-world:S92 "Run on the pinned framework install" is still planned. What it could change, and how this split stays easy to adjust:
- Manifest: agent-world's `install sync` under the new manifest writes `.claude/core/**` and rewrites the three CLI files as shims; nothing is deleted, since the old paths remain. If S92 settles a different manifest layout, `core/` is one include line and one exclude line.
- Hook wiring: no hook moves and no printed hook line changes (`session-digest.sh` still calls `../tools/backlog-check.mjs`). If S92 wires hooks to call core directly, it repoints one line per hook; the shims let either form work.
- Permission lines: agent-world's `settings.json` names `.claude/tools/*.mjs`; they keep working through the shims. Dropping the shims waits until S92 and F24 have repointed callers.
- Backlog check: the dependency stays `depends: [agent-world:S92]`. `lib/backlog-rules.mjs` checks only that the id exists in the sibling (`xref-unknown` when absent, `xref-unchecked` warning when agent-world is not checked out); it does not gate on the sibling's status, so F23 going in-progress or closed raises no finding.

### Task 1: Move the core to .claude/core/ behind shims

**Files:**
- Create: `.claude/core/` (by `git mv` of the 32 core files listed in Context), `.claude/tools/backlog-check.mjs`, `.claude/tools/backlog-write.mjs`, `.claude/tools/validate-plan.mjs` (shims)
- Modify: the 15 adapter files listed in Context; `.claude/framework.json`; every `.claude/tools/tests/*.test.mjs` whose `../lib/<core lib>` import or read must point at `../../core/lib/` (core tests included for now; they move in Task 2)
- Test: `.claude/tools/tests/session-digest.test.mjs`, `.claude/tools/tests/install-lib.test.mjs`, `.claude/tools/tests/install-cli.test.mjs`, `.claude/tools/tests/backlog-cli.test.mjs`

**Interfaces:**
- Consumes: the 32 core files at `.claude/tools/`.
- Produces: `.claude/core/{backlog-check,backlog-write,validate-plan}.mjs` and `.claude/core/lib/*.mjs`; shims at the old CLI paths with identical CLI behaviour.

- [ ] **Step 1: Baseline.** Run the full check (without the core glob) and record the pass count.
- [ ] **Step 2: Move.** `git mv` each core file to the same relative path under `.claude/core/`. Core-internal imports (`./lib/…`, `./…`) need no change.
- [ ] **Step 3: Shims.** Write each old CLI path as `import '../core/<name>.mjs'` with a one-line comment saying it forwards for callers and installed projects.
- [ ] **Step 4: Repoint.** Fix every adapter import and every test import or `readFileSync(new URL('../lib/<core lib>…'))` of a moved file. Update `.claude/framework.json` (include `core/`, exclude `core/tests/`) and `session-digest.test.mjs` (also copy `.claude/core`).
- [ ] **Step 5: Verify.** Full check passes with the same pass count as Step 1. Run `node .claude/tools/backlog-check.mjs --summary` and `node .claude/tools/validate-plan.mjs docs/superpowers/plans/2026-12-06-core-adapter-split.md` by hand: same output as before the move.
- [ ] **Step 6: Commit** `F23: move the core to .claude/core/ behind CLI shims`.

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
