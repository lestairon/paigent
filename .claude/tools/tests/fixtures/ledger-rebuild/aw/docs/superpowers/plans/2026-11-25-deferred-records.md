# Deferred Records Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deferred and carried findings become records under `## Deferred` on the item that found them (id `<item>-D<n>`, never reused), with `from:`, `touches:`, optional `rule:`, a dated `state:` and dated `left by:` lines; `backlog-check` errors on a malformed record, a dangling `taken by` or `left by`, or a broken id run, and warns on an open record that three closed steps have left; a pure exact-matching and grouping helper (shared directory, spec section, rule id) serves planner matching now and the P11 Deferred view later; `validate-plan` requires a plan to say "taken" or "left" for every open record its files meet; `/step` close-out writes records and applies taken and left; the planner text says how; and one back-fill converts the existing ledgers' carried and deferred lines into records "from back-fill", listing what it cannot place.

**Architecture:** New pure modules in `.claude/tools/lib/`: `deferred-records.mjs` (parse), `deferred-rules.mjs` (checks), `deferred-match.mjs` (meeting and grouping), `plan-deferred.mjs` (the plan's `## Deferred records` section and its check) and `deferred-backfill.mjs` (candidate lines, touches, record text), with the back-fill CLI `.claude/tools/deferred-backfill.mjs`. `lib/backlog-load.mjs` gains `loadRecords(root)` and stays the one lib module that reads files. `backlog-check.mjs` and `validate-plan.mjs` wire the checks in. `parseItem` is not changed (its key set is pinned by a test). Text: `/step` section 6 and one paragraph in `planner.md`, each pinned by a new text test that parses its fenced example with the new parsers.

**Tech Stack:** Node 24 ESM, `node:test` and `node:assert/strict`, no dependencies; Markdown agent and skill text.

**Spec:** `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` §5.12 (owner-approved 2026-11-24), as part P5 of the split proposal `docs/superpowers/plans/2026-11-24-pipeline-from-studies-split.md` v1.

**Backlog item:** S25

**Item file:** `.claude/backlog/items/S25-deferred-records.md`. **Ledger:** `.superpowers/sdd/2026-11-25-deferred-records/`. **Worktree:** `/home/lestairon/projects/agent-world/.worktrees/S25-deferred-records`, branch `step/S25-deferred-records`.

**Premise check (2026-11-25, planner).** The premise holds. No item has a `## Deferred` section and no tool reads one; deferred findings live only in ledger lines (93 candidate lines on ledgers that map to items and 20 on ledgers that do not, by Task 7's rule; table in Context). P1 (S21) gave the warning tier: a finding with `level: 'warning'` prints as `- ! ` and does not set exit 1 (`reportLines`, Context). The graph does not index `.claude/` text or the `.mjs` tools; every file was read directly and the excerpts are below. Facts the spec does not state, settled in Owner decisions: `parseItem`'s result shape is pinned (`backlog-parse-backticks.test.mjs` asserts its exact keys), and any `errors` entry drops an item from the index, the order chains and the digest, so records are parsed beside it, never into it; "left by three closed steps" needs a field the checker can count without git; the planner has no shell and its plan's files do not exist before it writes them, so it matches records itself and `validate-plan` (already run at `/step` 2.5) checks the result.

## Owner decisions

- 2026-11-25 — ruling (planner) — **Record form.** A record is one line `- <item>-D<n> — <what>` followed by field lines indented two spaces: `from:`, `touches:`, optional `rule:`, `state:`, and zero or more `left by:` (exact grammar in Context, "Record grammar"). `state:` is `<YYYY-MM-DD> — open`, `<YYYY-MM-DD> — taken by <id>` or `<YYYY-MM-DD> — dismissed (<reason>)`. `touches:` holds backticked repo paths and `§N.M` sections of the item's own `spec:`; the word `unknown` is allowed only on a back-fill record. Touched paths need not exist (files move; old records must not start failing). Why: the spec leaves the markdown to the builder (§13) as long as a parser reads it without guessing. Cost if wrong: a parser and two text examples.
- 2026-11-25 — ruling (planner) — **Records are parsed beside `parseItem`, not inside it.** New `parseDeferred(text, { spec })` and `loadRecords(root)`; a malformed record is a `deferred-format` error finding, never an entry in `it.errors`, so one bad record cannot blank the digest or drop a closed item from the index. Cost if wrong: one more read per item file in `backlog-check`.
- 2026-11-25 — ruling (planner) — **"Left" is a field.** Close-out appends `left by: <YYYY-MM-DD> — <step id> — <reason>` to each record the plan left. The warning `deferred-stale` fires on an open record with at least three distinct `left by` ids whose items are `closed`. P11's view reads the same lines for "the steps that left it" (spec 7.5). Cost if wrong: a field and a count.
- 2026-11-25 — ruling (planner) — **"Never reused" is checked as far as a snapshot can.** Errors: the id's prefix is not the owning item's id; an id appears twice anywhere; an item's ids are not exactly `D1`..`Dn` (a gap means a record was deleted; records are dismissed, never deleted). A deleted last record whose id is then reused cannot be seen without history; the module's header comment says so. Cost if wrong: an over-strict error on hand-edited items.
- 2026-11-25 — ruling (planner) — **Matching.** Two paths meet when equal, when one is a directory path (ending `/`) that the other starts with, or when both have the same directory (the text up to and including the last `/`; a top-level file meets only itself). Two sections meet when they belong to the same spec file and are equal or one is an ancestor (`§5` meets `§5.12`; `§5.1` does not meet `§5.12`). Grouping keys are exact: `path:<directory>`, `section:<spec>#<§N.M>`, `rule:<id>`. Cost if wrong: one helper, used by `validate-plan` now and P11 later.
- 2026-11-25 — ruling (planner) — **Who matches.** The planner reads the open records itself (it has Read and Grep, no shell) after drafting each task's `**Files:**`, and writes a `## Deferred records` section in the plan (after `## Review Focus`, before `### Context`) with one line per meeting record, `- <id> — taken — Task <n>` or `- <id> — left — <reason>`, or the single line `- none`. `validate-plan` checks it against the records, only while the plan's item is not `closed`, so old plans validate unchanged. No change to `/step` section 2 or its `allowed-tools`: 2.5 already sends `validate-plan` findings back to the planner once. Cost if wrong: one paragraph of planner text and one lib module.
- 2026-11-25 — ruling (planner) — **Back-fill scope.** Every `.superpowers/sdd/<dir>/progress.md` whose `<dir>` equals the file stem of a `closed` item's `plan:` (table in Context; every claimed ledger's item is closed today), and only for items with no close-out records yet; candidate lines by Task 7's mechanical rule; records numbered in ledger line order after the item's highest existing id; `touches:` from the paths and sections the line names that resolve to exactly one tracked file, else `unknown`; nothing judged by meaning. Ledgers no item claims (`2026-11-10-pipeline-state`, `2026-11-11-pipeline-commands`, `v0-c`), and every other line containing "deferred" or "carried" that the rule does not select, are listed in the report, not converted. S9's item is never written. Why: the spec's "about 70 lines across six ledgers" was counted before S21–S24 existed; "the existing ledgers" is the instruction, and the report makes every skipped line visible. Cost if wrong: records on old closed items that a later step dismisses.

## Global Constraints

- Files this step may change: create `.claude/tools/lib/deferred-records.mjs`, `.claude/tools/lib/deferred-rules.mjs`, `.claude/tools/lib/deferred-match.mjs`, `.claude/tools/lib/plan-deferred.mjs`, `.claude/tools/lib/deferred-backfill.mjs`, `.claude/tools/deferred-backfill.mjs` and the new tests the tasks name; modify `.claude/tools/lib/backlog-load.mjs` (add `loadRecords` only), `.claude/tools/backlog-check.mjs`, `.claude/tools/validate-plan.mjs`, `.claude/skills/step/SKILL.md` section 6 only (between `## 6. Close-out, one commit` and `## 7.`), `.claude/agents/planner.md` (one new **Deferred records.** paragraph and one sentence in **Plan format.**); in Task 8 only, the `## Deferred` sections of item files under `.claude/backlog/items/`, `.claude/backlog.md` and the report in the ledger. Plus this step's ledger.
- Do not change `.claude/tools/lib/backlog-parse.mjs` (`backlog-parse-backticks.test.mjs` pins `Object.keys(parseItem(...))` to `['file', 'meta', 'evidence', 'decisions', 'errors']`), `lib/backlog-rules.mjs`, `lib/plan-rules.mjs` (P9 edits it next), `lib/split-rules.mjs` or the proposal format, any `lib/view-*.mjs` or `backlog-view/` file (P11 builds the view), or any existing test file. Import `backtickPaths`, `parseItem`, `planTasks` and `outsideFences` freely.
- `SKILL.md`: never edit its frontmatter (`step-measures-text.test.mjs` asserts line 5 is the `allowed-tools` line; do not widen it), section 0's **Measures.** and **History.** paragraphs, or any section but 6. Keep the words `step-unit-text.test.mjs` checks in section 6 (Context) and keep the first `## Summary` before `On the item:`.
- Lib modules are pure (no IO, never throw on any string input) except `backlog-load.mjs`, which reads and never writes. CLIs exit 2 on a usage error.
- Every backticked word in agent or skill text that has a `/` and whose first segment exists at the repo root must be a path that exists, or contain `<` (preflight `missing-path`). Each agent file keeps exactly one `output-contract:` line. Never write the word spawn before a backticked agent name that has no file under `.claude/agents/`.
- No world code, no cargo. Never read `.env`. Never write under `~/projects/agent-world-data`, outside the worktree, in `.worktrees/S9-*` or in S9's item.
- Full check before each commit, from the worktree root `/home/lestairon/projects/agent-world/.worktrees/S25-deferred-records`:
  1. `node --test '.claude/tools/tests/*.test.mjs'` — all pass;
  2. `node .claude/tools/backlog-check.mjs --check --root /home/lestairon/projects/agent-world/.worktrees/S25-deferred-records` — exit 0 and `backlog: N items, no contradictions` (`- ! ` warning lines allowed);
  3. `node .claude/tools/preflight.mjs --root /home/lestairon/projects/agent-world/.worktrees/S25-deferred-records` — exit 0, no `- ✗` line. A finding already present on the branch base (before Task 1) is named in the report and not fixed.

## Review Focus

- Records never enter `it.errors`: a malformed record yields a `deferred-format` error and the item still appears in the index, the order chains and the digest.
- Every rule in Context "Record grammar" has a passing and a failing test case; the parser never throws (try empty text, CRLF, a lone `## Deferred`, fields before any record, a fence line).
- `deferred-stale` is a warning (`level: 'warning'`), counts distinct `left by` ids whose items are `closed`, and fires only on `open` records; every other deferred rule is an error.
- `validate-plan` on every existing plan in `docs/superpowers/plans/` (not `-split.md`) gives the same exit code before and after Task 4 (the check applies only while the plan's item is not `closed`); Task 4's report lists the before and after exit codes.
- The text examples in `SKILL.md` section 6 and `planner.md` are fenced `~~~text` blocks the new text test parses with `parseDeferred` and `planDeferred` with zero problems.
- Back-fill is mechanical: the selection rule, the touches rule and the numbering are exactly Task 7's; the CLI is idempotent (a second `--write` adds nothing); the report lists every unplaced and unselected line; no record is written on S9's item or outside the worktree.
- This plan's own `## Deferred records` section predates the records (prose, not lines). After Task 8, `validate-plan` on this plan would list the back-filled records its files meet; it is not re-run on this plan after Task 8 (a plan revision would first add those lines).
- Scope: diffs touch only the files in Global Constraints; `git diff` of `SKILL.md` shows hunks only between `## 6.` and `## 7.`.

## Deferred records

No record existed when this plan was written, so no line below is in the checked form yet. Three records Task 8 will create name this step's section or its inputs: S24 has no records, so its carried block's bullets (ledger lines 14–30, Context) become `S24-D1`..`S24-D17` in order. Close-out applies these three as if they were lines of this section (and Task 8 confirms the ids). They are written as prose, not `- ` lines, so `validate-plan` does not read ids that do not exist yet. Every other back-filled record is created after planning and is not this plan's to take.

S24-D2 (section 6 "A later ## Summary replaces it; never write a second one" is self-contradictory): taken, Task 5.

S24-D3 (reviewer.md does not say what summary a branch review writes): left. That is reviewer text (`reviewer.md`, P4's area), and this step's close-out reads only the branch review's minors.

S24-D4 (the branch-review prompt lacks full_check, fault and summary): left. The branch-review prompt is in `/step` section 5, which this step does not edit, and section 4's hard-check gate already covers branch reviews.


### Context

#### Spec §5.12 (verbatim)

~~~text
### 5.12 Deferred records (owner, 2026-11-24)

Deferred and carried findings are scattered today: about 70 lines across six
ledgers, none visible on the page. The owner wants them kept in check and
related ones seen together. [owner]
- A deferred finding becomes a record under `## Deferred` on the item that
  found it, id `<item>-D<n>` (e.g. `S18-D2`), never reused. One line plus
  fields: what it is; `from:` the review or ledger file; `touches:` paths
  and spec sections; `rule:` if one applies; `state:` open | taken by
  <item> | dismissed (<reason>), dated.
- `/step` close-out writes them from the branch review's minors and the
  carried list in `progress.md`, in the close-out commit.
- The planner of a step is handed the open records whose `touches:` share a
  path prefix or spec section with its plan's files, and records for each
  "taken" (with the task) or "left" (with a reason) in the plan. Taking one
  sets its `state:` in the step's close-out commit.
- `backlog-check` warns on an open record that three closed steps touching
  its paths have left, and errors on a malformed record or a dangling
  `taken by`.
- Grouping is exact: shared path prefix, spec section or rule id. Grouping by
  meaning is later, if exact grouping misses (section 12).
- Back-fill (my call): one task converts the carried and deferred lines of the
  existing ledgers into records on their items, marking each "from back-fill";
  lines it cannot place are listed in the step's report, not guessed.
~~~

Spec §7.5 (P11 builds it; this step's helper serves it): "A **Deferred** node at the top of the tree lists open records (5.12) grouped by shared path prefix, then spec section, then rule; a record in several groups shows in each, marked. Selecting one shows its fields, the item that found it and the steps that left it. Each item's pane shows its own records."

Split proposal, P5: "**Responsibility:** Deferred and carried findings as `<item>-D<n>` records under `## Deferred`, checked, handed to planners and back-filled. **Rule check:** Backlog parsing and checking plus `/step` and planner text, one responsibility (deferred records); reuses P1's warning tier, so it depends on P1; no economy code." Its shared-file note: "Each part edits a different section of [SKILL.md] (… P5: close-out …)".

#### Record grammar (Tasks 1, 5, 6 and 7 must all produce and accept exactly this)

~~~text
## Deferred
- S18-D1 — `split:` is not checked to be a file
  - from: `.superpowers/sdd/2026-11-24-split-during-planning/branch-review.md`
  - touches: `.claude/tools/lib/backlog-rules.mjs`, §5.10
  - rule: R4
  - state: 2026-11-25 — open
  - left by: 2026-11-26 — S26 — touches only the rules module's split checks
- S18-D2 — usage string omits --split
  - from: back-fill — `.superpowers/sdd/2026-11-24-split-during-planning/progress.md`:53
  - touches: unknown
  - state: 2026-11-25 — dismissed (fixed in S21)
~~~

- The section is the lines after a line exactly `## Deferred` up to the next line starting `## `, or the end. Blank lines are ignored. A line starting three backticks or `~~~` inside it is a problem (records are never fenced).
- Record line: `/^- ([A-Za-z][A-Za-z0-9]*)-D([1-9]\d*) — (\S.*)$/` gives `item`, `n` (a number) and `what` (trimmed). The separator is a space, an em dash (U+2014), a space.
- Field line: `/^  - (from|touches|rule|state|left by): (.*)$/` (exactly two spaces). Any other non-blank line, a field before the first record, an unknown key, a missing required field (`from`, `touches`, `state`) and a repeated `from`, `touches`, `rule` or `state` are problems.
- `from:` an optional `back-fill — ` prefix, then one backticked path, then an optional `:<digits>` after the closing backtick; gives `{ path, line: number | null, backfill: boolean }`. The path does not start with `/` or `~` and has no `..` segment.
- `touches:` comma-separated tokens (split on `/,\s*/`, each trimmed). A backticked token (no whitespace inside, not starting `/` or `~`, no empty, `.` or `..` segment except one trailing `/`) is a path. A token matching `/^§\d+(?:\.\d+)*$/` is a section; it needs the item's `spec:` (else a problem) and becomes `{ spec, section }`. `unknown` as the only token is allowed only when `from` is back-fill; then `paths` and `sections` are empty and `unknown` is true. Anything else, or no token, is a problem.
- `rule:` matches `/^[A-Za-z0-9][A-Za-z0-9._-]*$/`.
- `state:` matches `/^(\d{4}-\d{2}-\d{2}) — (?:(open)|taken by ([A-Za-z][A-Za-z0-9]*)|dismissed \((.+)\))$/` and gives `{ date, kind: 'open' | 'taken' | 'dismissed', by, reason }` (`null` where absent).
- `left by:` matches `/^(\d{4}-\d{2}-\d{2}) — ([A-Za-z][A-Za-z0-9]*) — (\S.*)$/` and gives `{ date, by, reason }`.
- A problem is `{ line, message }` with the 1-based line number in the item file. A record with any problem is left out of `records`, so checks never see half a record.

#### `.claude/tools/lib/backlog-parse.mjs` (exports used: `parseItem`, `backtickPaths`; not edited)

~~~js
const DATED = /^-\s+(\d{4}-\d{2}-\d{2})\s+—\s+(.*)$/
// sectionLines(lines, start, heading) keeps only lines starting '- ' under '## <heading>';
// indented field lines are dropped, which is why records need their own collector.
export function parseItem(text, file) { /* … */ return { file, meta, evidence, decisions, errors } }
// meta.spec is the item's spec path when given; meta.status, meta.kind, meta.id as in frontmatter.
const CODE_SPAN = /(?<!`)`([^`\n]+)`(?!`)/g
const LINE_SUFFIX = /:\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/

// Repo-relative paths named in `code spans`. A span counts when, after
// dropping a #anchor, a :line suffix (:23, :29-35, :1,4-6) and a leading ./,
// it has a '/', no whitespace, no <>, no scheme, does not start with / or ~,
// and has no empty, '.' or '..' segment except one trailing '/'. Unique, in
// first-seen order. No IO: the caller decides whether a path is a file.
export function backtickPaths(text) {
  const out = []
  for (const m of String(text).matchAll(CODE_SPAN)) {
    const p = spanPath(m[1])
    if (p !== null && !out.includes(p)) out.push(p)
  }
  return out
}

function spanPath(span) {
  const p = span.replace(/#.*$/, '').replace(LINE_SUFFIX, '').replace(/^\.\//, '')
  if (!p.includes('/') || /[\s<>]/.test(p) || SCHEME.test(p) || /^[/~]/.test(p)) return null
  const segments = (p.endsWith('/') ? p.slice(0, -1) : p).split('/')
  return segments.some((s) => s === '' || s === '.' || s === '..') ? null : p
}
~~~

`backlog-parse-backticks.test.mjs` (not edited):

~~~js
test('parseItem keeps its shape', () => {
  const it = parseItem(SAMPLE, 'x.md')
  assert.deepEqual(Object.keys(it), ['file', 'meta', 'evidence', 'decisions', 'errors'])
~~~

`lib/backlog-rules.mjs` `checkItems(items, facts)` turns every `it.errors` entry into a `parse` finding and skips the item; `lib/backlog-render.mjs` and `lib/backlog-order.mjs` keep only items with `errors.length === 0`, and `renderSummary` prints "N item files unreadable — the counts and current step are unknown" when any item has errors. A finding is `{ id, rule, message, level? }`; `facts.exists(path)` answers for a repo-relative path.

#### `.claude/tools/lib/backlog-load.mjs` (whole file)

~~~js
// The backlog item loader shared by backlog-check and the backlog view, so
// the two can never disagree on which files are items. The one module in
// lib/ that reads files; it never writes.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseItem } from './backlog-parse.mjs'

export function loadItems(root) {
  const dir = join(root, '.claude', 'backlog', 'items')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => parseItem(readFileSync(join(dir, f), 'utf8'), `.claude/backlog/items/${f}`))
}
~~~

#### `.claude/tools/lib/backlog-render.mjs`: the report and its warning tier (S21)

~~~js
// Findings → the --check report. A finding is an error unless its level is
// 'warning'; errors print first as "- ✗ ", warnings as "- ! ". Only errors
// set exit 1; with none, the no-contradictions line closes the report.
export function reportLines(findings, itemCount) {
  const errors = findings.filter((f) => !isWarning(f))
  const warnings = findings.filter(isWarning)
  const lines = [
    ...errors.map((f) => `- ✗ ${f.id}: ${f.rule} — ${f.message}`),
    ...warnings.map((f) => `- ! ${f.id}: ${f.rule} — ${f.message}`),
  ]
  if (errors.length === 0) lines.push(`backlog: ${itemCount} items, no contradictions`)
  return { lines, exitCode: errors.length === 0 ? 0 : 1 }
}
~~~

`renderSummary(items, findings, run, historyOf)` prints `errors: N — run …` with at most two error lines, then `warnings: N — run …`, within 8 lines.

#### `.claude/tools/backlog-check.mjs`: summary and main

~~~js
function summary(root) {
  try {
    const items = loadItems(root)
    if (items.length === 0) return ['backlog: no items']
    const exists = (p) => existsSync(join(root, p))
    return renderSummary(items, [...checkItems(items, { exists, onMain: () => null }), ...orderFindings(items, { known: KNOWN_DUPLICATE_KEYS })], liveRun(root), historyLookup(root))
  } catch (e) {
    return [`backlog: unreadable — ${e instanceof Error ? e.message : String(e)}`]
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  if (opts.mode === 'summary') {
    process.stdout.write(`${summary(opts.root).join('\n')}\n`)
    return 0
  }
  const items = loadItems(opts.root)
  const index = renderIndex(items)
  const file = join(opts.root, '.claude', 'backlog.md')
  if (opts.mode === 'write') writeIndex(file, index)
  const findings = [
    ...checkItems(items, {
      exists: (p) => existsSync(join(opts.root, p)),
      isFile: (p) => isFile(join(opts.root, p)),
      onMain: gitFacts(opts.root),
      requireGit: true,
    }),
    ...orderFindings(items, { known: KNOWN_DUPLICATE_KEYS }),
    ...indexFinding(file, index),
  ]
  const { lines, exitCode } = reportLines(findings, items.length)
  for (const line of lines) process.stdout.write(`${line}\n`)
  return exitCode
}

process.exitCode = main()
~~~

Its imports today: `loadItems` from `./lib/backlog-load.mjs`, `parseItem`, `lastHistory`, `checkItems`, `orderFindings`, and `renderIndex, renderSummary, reportLines`. The header comment lists the modes.

#### `.claude/tools/validate-plan.mjs`: main

~~~js
function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (!opts) {
    process.stderr.write(USAGE)
    return 2
  }
  let text
  try {
    text = readFileSync(opts.file, 'utf8')
  } catch (e) {
    process.stderr.write(`validate-plan: cannot read ${opts.file}: ${e instanceof Error ? e.message : String(e)}\n`)
    return 2
  }
  const backlogItemExists = (id) => itemExists(opts.root, id)
  let findings
  if (opts.split) {
    const specPath = parseProposal(text).spec
    let specText = null
    if (specPath !== null && !isAbsolute(specPath) && !specPath.split('/').includes('..')) {
      try {
        specText = readFileSync(join(opts.root, specPath), 'utf8')
      } catch {
        specText = null
      }
    }
    findings = checkSplit(text, { specText, backlogItemExists })
  } else {
    findings = checkPlan(text, { backlogItemExists })
  }
  for (const f of findings) process.stdout.write(`- ✗ ${f.rule} — ${f.message}\n`)
  return findings.length === 0 ? 0 : 1
}

process.exitCode = main()
~~~

#### `.claude/tools/lib/plan-rules.mjs`: exports to import (not edited)

~~~js
// → [{ text, line }] for the lines outside fenced blocks. A fence closes on a
// run of the same character at least as long as the one that opened it.
export function outsideFences(text) {
  const out = []
  let open = null
  String(text)
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const m = FENCE.exec(raw)
      if (open) {
        if (m && m[1][0] === open[0] && m[1].length >= open.length && raw.trim() === m[1]) open = null
      } else if (m) {
        open = m[1]
      } else {
        out.push({ text: raw, line: i + 1 })
      }
    })
  return out
}

const isSectionBoundary = (t) => /^#{1,3}\s/.test(t)

// → [{ n, title, line, end }] for the `### Task N:` headings outside fences.
// line is the heading's 1-based line; end is the 1-based line of the next level
// 1-3 heading outside fences, or the line count + 1, so task n's section is
// lines line .. end - 1.
export function planTasks(text) {
  const tasks = []
  let current = null
  for (const { text: t, line } of outsideFences(text)) {
    if (!isSectionBoundary(t)) continue
    const m = /^### Task (\d+):\s*(.*?)\s*$/.exec(t)
    if (current) current.end = line
    current = m ? { n: Number(m[1]), title: m[2], line, end: 0 } : null
    if (current) tasks.push(current)
  }
  if (current) current.end = String(text).split(/\r?\n/).length + 1
  return tasks
}
~~~

`checkPlan(text, opts)` reads the header up to the first `## ` line; an `## Owner decisions` entry must start with a date or `OPEN`; a task body runs to the next level 1–3 heading. So the plan's `## Deferred records` section sits after `## Review Focus` and before `### Context`, never inside a task or under `## Owner decisions`.

#### `.claude/skills/step/SKILL.md` section 6 today (whole)

~~~text
## 6. Close-out, one commit

After the last fix (task fix rounds and branch fix waves done), write the step's
own `## Summary` in `progress.md`, in the block order of section 4: five lines in
the form of `.claude/agents/implementer.md`'s **Summary**, under its writer rules,
drawn from the reviewed task summaries (the last `## Summary` of each
`task-<N>-review.md`) and the branch review. A later `## Summary` replaces it;
never write a second one.

On the item: an `## Evidence` line naming the commit range and the ledger's
`progress.md`, the section 3 rulings if not already there, status `built`.
`git add` the ledger directory (its `.gitignore` keeps the `*.diff` packages
out). Run `backlog-check.mjs --root <worktree>` (write mode); it must exit 0.
Commit the item, `.claude/backlog.md` and the ledger.

~~~

`step-unit-text.test.mjs` (not edited) slices section 6 and requires in it: `## Summary`, `progress.md`, `after the last fix` (it case-folds "After the last fix"), `reviewed`, `task summaries`, `branch review`, `.claude/agents/implementer.md`, and the first `## Summary` before `On the item:`. Importing that file would also register its tests a second time, so the new text test defines its own `read` and `section` helpers (copy them: `read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')`; `section(text, start, end)` returns the slice from the first `start` to the first `end` after it, `''` if either is missing).

Section 4 already places carried minors in `progress.md`: "After them come `## Attempts`, `## Summary`, `## History`, `## Measures`, and any other block (carried minors) after those." Recent ledgers name that block `## Carried minors (deferred)`.

#### `.claude/agents/planner.md` **Plan format.** paragraph today

~~~text
**Plan format.** The plan is `docs/superpowers/plans/<date>-<slug>.md`, in the shape the existing plans in that directory use:
- the title `# <Name> Implementation Plan`, then the line "For agentic workers: REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans";
- header lines `**Goal:**`, `**Architecture:**`, `**Tech Stack:**`, `**Spec:**` and `**Backlog item:** <id>`, where the id names an existing item;
- `## Owner decisions` (optional; every entry starts with a date or `OPEN`), `## Global Constraints` (including the full check to run before each commit), `## Review Focus`, then `### Context`;
- tasks as `### Task N: <title>`, numbered from 1 without gaps, each with `**Files:**` (Create, Modify, Test), `**Interfaces:**` (Consumes, Produces) and `- [ ] **Step N: …**` steps whose last step is the commit, with the commit message.
The orchestrator runs `validate-plan.mjs` on your plan and sends the findings back once; match the plan format exactly.

~~~

#### S24's carried block (`.superpowers/sdd/2026-11-25-the-unit-in-agent-text/progress.md`, heading on line 13, bullets on lines 14–30)

~~~text
## Carried minors (deferred)
- branch: SKILL.md Hard checks names "(Task 5)", a plan task number leaked into skill text
- branch: section 6 "A later ## Summary replaces it; never write a second one" is self-contradictory wording
- branch: reviewer.md does not say what summary a branch review writes; later part (P5) should settle it
- branch: branch-review prompt lacks full_check/fault/summary, so the new gate would overturn every branch review until a later part adds them
- branch: section 4 item 2 does not mention the implementer summary that reviewer.md says it receives
- branch: Fix waves paragraph and extended items 1 and 3 are unwrapped, unlike the rest of section 4
- branch: test file has a stray blank line between imports and calls ledgerMeasures twice in one assertion
- task-1: fill() runs the generic <...> replacement after the specific ones, so the "<what was built, in the plan's terms>" placeholders all become "word"; harmless.
- task-2: ledgerMeasures import placed after blank line in step-unit-text.test.mjs
- task-2: example-finding test calls ledgerMeasures twice
- task-2: red run not observed
- task-3: the "important" assertion only checks the word appears in the paragraph, not that it sits beside safe: and open:
- task-4: item 3 first line in SKILL.md is now far over the wrapped line width (unwrapped replacement).
- task-5: SKILL.md item 1 has one over-long line (the reflow stops short of the 80-column wrap used elsewhere).
- task-5: Attempts paragraph says "the cap fallback, below" but the cap fallback is not described below it yet.
- task-7: The test checks 'not a unit' but not 'never a node'. The brief allows either.
- task-8: stray blank line between the ledger-blocks import and the view-ledger import in step-unit-text.test.mjs
~~~

#### Ledgers and the items that claim them, with the planner's dry run of Task 7's selection rule

`<dir>` equals the file stem of the item's `plan:` (e.g. S24's `plan: docs/superpowers/plans/2026-11-25-the-unit-in-agent-text.md`).

| ledger dir | item | candidate lines |
|---|---|---|
| `2026-10-31-spacetimedb-spike` | S1 | 12 |
| `2026-11-10-pipeline-state` | — (no item has this plan stem) | 5 |
| `2026-11-08-v0-d1-economy` | S5 | 1 |
| `2026-11-09-daily-review-report` | S7 | 0 |
| `2026-11-09-d1-conversation-fixes-and-gate` | S6 | 0 |
| `2026-11-11-economy-measurements` | S10 | 3 |
| `2026-11-11-track-a-fixes` | S12 | 3 |
| `2026-11-11-pipeline-commands` | — (no item has this plan stem) | 13 |
| `2026-11-11-fast-ticks-parallel-seeds` | S11 | 3 |
| `2026-11-12-contracts-that-deliver-goods` | S13 | 10 |
| `2026-11-21-wake-fixes` | S14 | 2 |
| `2026-11-22-readings-cleanup` | S15 | 0 |
| `2026-11-23-backlog-view` | S17 | 3 |
| `2026-11-23-k3-shock-rerun` | S16 | 2 |
| `2026-11-24-batching-and-cache-health` | S19 | 2 |
| `2026-11-25-ledger-blocks-and-their-readers` | S22 | 4 |
| `2026-11-24-split-during-planning` | S18 | 9 |
| `2026-11-25-the-unit-in-agent-text` | S24 | 17 |
| `2026-11-25-order-as-position` | S21 | 3 |
| `2026-11-25-step-measures` | S23 | 19 |
| `v0-c` | — (no item has this plan stem) | 2 |

The S5 candidate (line 50, "Ruling carried: … (Task 6 Minor 4) — cost if wrong: …") is a known false positive of the mechanical rule; it is converted like any other (a later step may dismiss it), and Task 8's report names it.

Sample lines:
- S10 line 25, selected by rule (b): `Task 2: minor (deferred): render tests were written after the code; one mutation check only.`
- S18 line 45, rule (b): `Task 3: complete (commits 4dbe677..73e906e, review clean; 2 minors deferred: --split spec path guard does not resolve symlinks; header usage comment lacks --split)`
- S18 line 53, rule (b): `Deferred minors (carried): split: not checked to be a file; stale "changed" badge on dropped parts; …`
- S19 line 37, rule (b): `Deferred minors: orphan wrap line in SKILL.md; reviewer.md "big output" bullet relies on its scope sentence …`
- S23 lines 17 and 22, rule (a): `- branch-fix-1: the evidence line pools actions/turn across agent types, while S19's section 5 measure is per agent type` and `- branch: the evidence line pools …` (identical after the source prefix: line 22 is dropped as a duplicate).
- S23 `- task-8: none`, rule (a): skipped.
- Not selected: `Task 1: complete (commits 85e7296..072f04d, review clean after 1 fix round, 1 minor deferred)` (no colon after "minor"); `Ruling: 6a Important 2 fixed now, not deferred: …` (starts with `Ruling`, and has no "minor").

Tracked `SKILL.md` files: `.claude/skills/step/SKILL.md` and `.claude/skills/world-run/SKILL.md`, so a bare `SKILL.md` in a ledger line is ambiguous and resolves to nothing.

#### Test patterns to copy

CLI tests (`backlog-cli-order.test.mjs`): `spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' })` on a `mkdtempSync(join(tmpdir(), '<name>-'))` root; items written to `.claude/backlog/items/<id>.md` with frontmatter `id`, `title`, `kind`, `status`, `order` and empty `## Evidence` and `## Decisions`; `run(root)` (write mode) before `--check` so the index exists. Expected lines: `/^- ✗ S21: duplicate-order — …$/m` for an error, a line starting `- ! ` for a warning, `/no contradictions/` when there is no error. A `closed` step needs a `commit:` that is on `main`, so CLI fixtures use `status: built` or `planned`; tests where "closed" is the point call `deferredFindings` directly with parsed items (`backlog-cli.test.mjs` shows the `git init -b main` pattern if a CLI case needs one).


### Task 1: Parse deferred records beside the item

**Files:**
- Create: `.claude/tools/lib/deferred-records.mjs`
- Modify: `.claude/tools/lib/backlog-load.mjs` (add `loadRecords`; `loadItems` unchanged)
- Test: `.claude/tools/tests/deferred-records.test.mjs`

**Interfaces:**
- Consumes: `parseItem` from `lib/backlog-parse.mjs` (for `meta.id`, `meta.spec`, `meta.status`); the Record grammar (Context).
- Produces: `parseDeferred(text, { spec } = {})` → `{ records, problems }`. A record is `{ id, item, n, what, line, from: { path, line, backfill }, touches: { paths, sections, unknown }, rule, state: { date, kind, by, reason }, leftBy: [{ date, by, reason }] }`, where `id` is `<item>-D<n>`, `line` the record line's 1-based number, `sections` a list of `{ spec, section }`, `rule` a string or `null`. A problem is `{ line, message }`. `loadRecords(root)` → one entry per item file, in `loadItems`' file order: `{ file, id, spec, status, records, problems }` (`id`, `spec`, `status` from `parseItem(...).meta`, `undefined` when absent; `file` in the same `.claude/backlog/items/<f>` form as `loadItems`).

- [ ] **Step 1: Write the failing tests** in `deferred-records.test.mjs` (header comment: "Deferred records under ## Deferred: the grammar of plan 2026-11-25-deferred-records (S25)."):
  - the Context grammar example (both records) parses to two records with no problems; check every field of both, including `from.line === 53` and `from.backfill === true` on the second, `touches.sections` equal to `[{ spec: <given spec>, section: '§5.10' }]` on the first, `leftBy.length === 1`, `state.kind` `'open'` and `'dismissed'` with `reason === 'fixed in S21'`;
  - `taken by S26` gives `kind: 'taken', by: 'S26'`;
  - text without `## Deferred` gives `{ records: [], problems: [] }`; the section stops at the next `## ` heading (a bullet after `## Scope` is not read);
  - one failing case per grammar rule, each giving exactly one problem with the right line number and no record: a hyphen instead of the em dash in the record line, `D0`, a field before any record, an unknown key, three-space indent, a missing `state`, a repeated `touches`, a `from` path starting `/`, a `from` with `..`, an unbackticked touches path, a section with no `spec` given, `touches: unknown` on a non-back-fill record, `touches: unknown, §5`, an empty touches, a bad `rule` (`R 4`), a bad state (`2026-11-25 — closed`), a `dismissed ()` with an empty reason, a bad `left by` (missing reason), a fence line inside the section;
  - a good record after a bad one is still returned;
  - CRLF text parses like LF; `parseDeferred(undefined)`, `parseDeferred('')` and `parseDeferred('## Deferred')` do not throw;
  - `loadRecords` on a temp root with two item files (one with a record, one without) returns both entries in file order with `id`, `spec`, `status`; on a root with no items directory returns `[]`;
  - `parseItem` of an item with a malformed record still has `errors: []` (records never reach `it.errors`).
- [ ] **Step 2: Run** `node --test .claude/tools/tests/deferred-records.test.mjs` and see it fail.
- [ ] **Step 3: Implement `parseDeferred`** in `lib/deferred-records.mjs` (header comment: what it parses, "No IO, never throws", and that records are kept out of `parseItem`'s `errors` on purpose, with the reason from Owner decisions). Split on `/\r?\n/`; collect the section; walk lines, opening a record on a record line and attaching field lines; validate each field by the Record grammar; at the end of each record, check required and repeated fields; push the record only when it has no problem. Coerce `text` with `String(text ?? '')`.
- [ ] **Step 4: Add `loadRecords(root)`** to `lib/backlog-load.mjs`: same directory, filter and sort as `loadItems`; for each file read the text once, take `meta` from `parseItem`, and return `parseDeferred(text, { spec: meta.spec })` merged with `file`, `id`, `spec`, `status`. Update the header comment ("shared by backlog-check, validate-plan and the backlog view … the one module in lib/ that reads files").
- [ ] **Step 5: Run** the test file, then the full check (Global Constraints); all pass.
- [ ] **Step 6: Commit** the module, `backlog-load.mjs` and the test with message `feat(backlog): parse ## Deferred records beside the item (S25)`.

### Task 2: backlog-check checks deferred records

**Files:**
- Create: `.claude/tools/lib/deferred-rules.mjs`
- Modify: `.claude/tools/backlog-check.mjs`
- Test: `.claude/tools/tests/deferred-rules.test.mjs`, `.claude/tools/tests/backlog-cli-deferred.test.mjs`

**Interfaces:**
- Consumes: `loadRecords` and record shapes (Task 1); `loadItems`; `reportLines`' warning tier (Context).
- Produces: `deferredFindings(loaded, items, facts)` → findings `{ id, rule, message, level? }`, where `loaded` is `loadRecords`' result, `items` is `loadItems`' result and `facts.exists(path)` answers for a repo-relative path. Rules (all errors except the last):
  - `deferred-format`: one per problem, message `<file>:<line>: <message>`, `id` the item's id (or the file when the id is missing);
  - `deferred-id`: a record whose `item` is not the owning item's id; an id that appears more than once across all items (reported once, naming both files); an item whose ids, sorted, are not exactly `D1`..`Dn` (message names the missing numbers and says "records are dismissed, never deleted"); the run check is skipped for an item with any `deferred-format` problem, since a malformed record is left out of `records` and would read as a gap;
  - `deferred-taken-by`: `state` `taken by X` where no item has id X, or X's item is not a `step`;
  - `deferred-left-by`: a `left by` X with the same test;
  - `deferred-from`: `facts.exists(from.path)` is false;
  - `deferred-stale` (`level: 'warning'`): `state.kind === 'open'` and at least three distinct `leftBy[].by` whose items are steps with `status: closed`; message `<record id> is open and was left by <ids>; take it or dismiss it`.
  An entry whose item file has parse errors (its `items` entry has `errors.length > 0`, matched by `file`) is skipped: `checkItems` already reports it.

- [ ] **Step 1: Write the failing unit tests** in `deferred-rules.test.mjs`, building `loaded` with `parseDeferred` and `items` with `parseItem` on in-memory texts: one passing fixture with no finding; then each rule fires alone on a minimal fixture (wrong prefix `S19-D1` on S18, a duplicate id on two items, a gap D1, D3 (and no gap finding when D2 is present but malformed: only its `deferred-format`), `taken by S99`, `taken by K1` where K1 is a criterion, `left by S99`, a `from` path `facts.exists` rejects, a malformed record); `deferred-stale` fires with three closed leavers, not with two closed plus one `built`, not with three repeats of one id, not on a `dismissed` record, and has `level === 'warning'` while every other finding has no `level`; an item with a frontmatter error yields no deferred finding.
- [ ] **Step 2: Write the failing CLI tests** in `backlog-cli-deferred.test.mjs` (pattern in Context): on a temp root, a `built` step with a valid record and its `from` file present gives `--check` exit 0 and `no contradictions`; a malformed record gives exit 1, a `- ✗ S18: deferred-format — ` line, and the item's row still in `.claude/backlog.md` after write mode; `--summary` with that malformed record exits 0, prints `errors: 1` and still prints the `current:` line (not "unreadable").
- [ ] **Step 3: Run** both files and see them fail.
- [ ] **Step 4: Implement** `lib/deferred-rules.mjs` (header comment: the rules, the warning, and the "never reused" limit from Owner decisions). Wire it into `backlog-check.mjs`: import `loadRecords`; in `main` add `...deferredFindings(loadRecords(opts.root), items, { exists })` to `findings` before `indexFinding`; in `summary` add the same with the summary's `exists`, inside the existing `try`. Add one header-comment line: "deferred records (## Deferred) are checked by lib/deferred-rules.mjs".
- [ ] **Step 5: Run** the two files, then the full check; all pass, and `backlog-check --check` on the worktree still exits 0 (no item has records yet).
- [ ] **Step 6: Commit** with message `feat(backlog): backlog-check errors on bad deferred records and warns on stale ones (S25)`.

### Task 3: Exact matching and grouping

**Files:**
- Create: `.claude/tools/lib/deferred-match.mjs`
- Test: `.claude/tools/tests/deferred-match.test.mjs`

**Interfaces:**
- Consumes: record shape (Task 1).
- Produces (all pure): `dirOf(path)` (a path ending `/` is its own directory; else the text up to and including the last `/`; a top-level file is itself); `pathsMeet(a, b)`; `sectionsMeet(a, b)` on `{ spec, section }`; `recordMeets(record, { paths = [], sections = [] })` (true when any record path meets any given path or any record section meets any given section; an `unknown` record never meets); `groupKeys(record)` → ordered unique keys `path:<dirOf(p)>` for each path, `section:<spec>#<section>` for each section, `rule:<rule>` when set; `groupRecords(records)` → `{ groups: [{ key, kind: 'path' | 'section' | 'rule', ids }], multi: [ids in more than one group] }`, groups sorted path, then section, then rule, then by key; ids in input order. Used by Task 4 and later by P11's Deferred node (spec 7.5).

- [ ] **Step 1: Write the failing tests:** `dirOf` on `a/b/c.mjs`, `a/b/`, `CLAUDE.md`; `pathsMeet` true for equal, same directory (`a/b/x.mjs`, `a/b/y.mjs`), directory containing (`a/` and `a/b/c.mjs`, either order), false for `a/b/x.mjs` and `a/c/x.mjs`, for `a/bc/x` and `a/b/` (segment boundary), and for two different top-level files; `sectionsMeet` true for equal and for `§5`/`§5.12`, false for `§5.1`/`§5.12` and for equal sections of different specs; `recordMeets` for each kind and false for an `unknown` record; `groupRecords` on four records (two sharing a directory, two sharing a section, one with a rule) gives the expected groups in order and the record in two groups listed in `multi`; empty input gives `{ groups: [], multi: [] }`.
- [ ] **Step 2: Run** `node --test .claude/tools/tests/deferred-match.test.mjs` and see it fail.
- [ ] **Step 3: Implement** `lib/deferred-match.mjs` (header comment: "Exact grouping (spec §5.12): shared directory, spec section, rule id. No IO."). Section ancestry compares dot-separated parts after `§`, so `§5.1` is not an ancestor of `§5.12`.
- [ ] **Step 4: Run** the test file, then the full check; all pass.
- [ ] **Step 5: Commit** with message `feat(backlog): exact matching and grouping of deferred records (S25)`.

### Task 4: validate-plan checks the plan's Deferred records section

**Files:**
- Create: `.claude/tools/lib/plan-deferred.mjs`
- Modify: `.claude/tools/validate-plan.mjs`
- Test: `.claude/tools/tests/plan-deferred.test.mjs`, `.claude/tools/tests/validate-plan-deferred.test.mjs`

**Interfaces:**
- Consumes: `planTasks` and `outsideFences` from `lib/plan-rules.mjs`; `backtickPaths`; `recordMeets` (Task 3); `loadItems`, `loadRecords` (Task 1).
- Produces:
  - `planDeferred(text)` → `{ present, none, lines: [{ id, verdict: 'taken' | 'left', task, reason, line }], problems: [{ line, message }] }`, reading the `## Deferred records` section (outside fences; up to the next level 1–3 heading). Line forms: `- <id> — taken — Task <n>` (`task` a number), `- <id> — left — <reason>` (non-empty), or the single line `- none`. Lines not starting `- ` are prose and ignored; a `- ` line in any other form, `- none` beside other lines, or an id listed twice is a problem.
  - `planFiles(text)` → unique paths from the code spans (`backtickPaths`) on the lines of each task's `**Files:**` block (from the `**Files:**` line to the next line starting `**` in that task).
  - `planSections(text, spec)` → `{ spec, section }` for each `§N.M` on the header's `**Spec:**` line (before the first `## `), when `spec` is given.
  - `checkPlanDeferred(text, { item, records })` → findings `{ rule, message }`, where `item` is `{ id, status, spec }` or `null` and `records` is the flat list of all well-formed records. Returns `[]` when `item` is `null` or `closed`. Rules: `deferred-section` (a problem from `planDeferred`; or no section while a meeting open record exists), `deferred-unrecorded` (an open record that `recordMeets` the plan's files and sections and has no line), `deferred-unknown` (a line naming no record, or a record that is neither open nor already `taken by` nor `left by` this item), `deferred-task` (a `taken` line naming a task number `planTasks` does not have).
  - `validate-plan.mjs` (plan mode only; `--split` untouched): reads the plan's `**Backlog item:**` id (first word after the label, backticks stripped), finds that item in `loadItems(opts.root)` (no parse errors), flattens `loadRecords(opts.root)`'s records, and appends `checkPlanDeferred`'s findings to `checkPlan`'s. Header comment gains one line naming `lib/plan-deferred.mjs`.

- [ ] **Step 1: Before any change, record a baseline:** run `node .claude/tools/validate-plan.mjs <plan> --root <worktree>` on every file in `docs/superpowers/plans/` not ending `-split.md`, and keep each exit code (in the report).
- [ ] **Step 2: Write the failing unit tests** in `plan-deferred.test.mjs`: `planDeferred` on a section with one taken and one left line, on `- none`, on no section (`present: false`), and one problem case per malformed form; a fenced example section inside a code block is not read; `planFiles` on a two-task plan returns the Files paths and not paths named elsewhere; `planSections` reads `§5.12` from the Spec line; `checkPlanDeferred`: each rule fires alone; a closed item or `null` item gives `[]`; a record that does not meet and is not listed gives nothing; a record already `taken by` this item and listed passes.
- [ ] **Step 3: Write the failing CLI tests** in `validate-plan-deferred.test.mjs` (temp root with items and a minimal valid plan, as `validate-plan.test.mjs` builds one): a plan whose Files meet an open record and lack the section exits 1 with `- ✗ deferred-section — `; with a `taken` line it exits 0; the same plan whose item is `closed` exits 0 without the section.
- [ ] **Step 4: Run** both files and see them fail.
- [ ] **Step 5: Implement** `lib/plan-deferred.mjs` (header comment: the section's form and that the check applies only while the item is not closed, so old plans validate unchanged) and wire `validate-plan.mjs`.
- [ ] **Step 6: Re-run Step 1's loop** and confirm every exit code is unchanged; list before and after in the report.
- [ ] **Step 7: Run** the full check; all pass.
- [ ] **Step 8: Commit** with message `feat(plans): validate-plan requires taken or left for every open record a plan meets (S25)`.

### Task 5: /step close-out writes records and applies taken and left

**Files:**
- Modify: `.claude/skills/step/SKILL.md` (section 6 only)
- Create: `.claude/tools/tests/step-deferred-text.test.mjs`
- Test: `.claude/tools/tests/step-deferred-text.test.mjs`

**Interfaces:**
- Consumes: `parseDeferred` (Task 1); `planDeferred`'s line forms (Task 4); the words `step-unit-text.test.mjs` requires in section 6 (Context).
- Produces: in section 6, a **Deferred records.** paragraph with a fenced `~~~text` example starting `## Deferred`, placed after the step-summary paragraph and before `On the item:`; the commit sentence naming every item whose records changed; the S24-D2 wording fix. The test file's helpers `read`, `section`, `fillDeferred` (replaces `<YYYY-MM-DD>` with `2026-11-25`, `<id>` with `S25`, `<n>` with `3`, then any other `<…>` with `word`), reused by Task 6.

- [ ] **Step 1: Write the failing tests** in `step-deferred-text.test.mjs` (header comment: "Pins the deferred-record forms in /step section 6 and planner.md to their parsers (S25)."; own `read` and `section` helpers as Context says):
  - section 6 (from `## 6. Close-out` to `## 7.`) has a **Deferred records.** paragraph before `On the item:` and after the first `## Summary`;
  - it holds a fenced `~~~text` block whose first line is `## Deferred`; `parseDeferred(fillDeferred(block), { spec: 'docs/x.md' })` gives at least one record and no problems, and the record's `state.kind` is `open`;
  - the paragraph carries backticked line forms `state: <YYYY-MM-DD> — taken by <id>`, `left by: <YYYY-MM-DD> — <id> — <reason>` and `state: <YYYY-MM-DD> — dismissed (<reason>)`; each, filled and put under the example's record in place of (or after) its `state` line, parses with no problems;
  - the paragraph names `## Carried minors (deferred)`, `branch review`, `## Deferred records`, `taken`, `left`, `never reused`, `unknown` (as back-fill only) and `backlog-check`;
  - the old sentence that starts "A later" and ends "never write a second one." is gone (S24-D2) and section 6 says the step summary is edited `in place`;
  - the commit sentence of section 6 names `.claude/backlog.md`, the ledger and "every item whose records changed".
- [ ] **Step 2: Run** `node --test .claude/tools/tests/step-deferred-text.test.mjs` and see it fail.
- [ ] **Step 3: Edit section 6.** Replace "A later `## Summary` replaces it; never write a second one." with a sentence saying there is one step summary, and a later fix edits that block in place. Then insert the **Deferred records.** paragraph before `On the item:`, saying in plain sentences:
  1. Each minor of the branch review that no fix wave fixed, and each bullet of the ledger's `## Carried minors (deferred)` block, becomes a record under `## Deferred` on this item (add the heading at the end of the item file if it is missing). Bullets identical after their `task-<n>:` or `branch:` prefix make one record. Ids continue from the item's highest `D<n>` and are never reused. `from:` names the review or ledger file (with `:<line>` after the closing backtick for a ledger line); `touches:` the backticked paths and this spec's `§` sections the finding concerns, at least one (`unknown` is for back-fill records only); `rule:` when one applies; `state: <YYYY-MM-DD> — open`.
  2. For each `taken` line in the plan's `## Deferred records`, set that record's state to `state: <YYYY-MM-DD> — taken by <id>` (`<id>` this step's id) on the item that holds it; for each `left` line, add `left by: <YYYY-MM-DD> — <id> — <reason>` under the record.
  3. A record is never deleted: one that will not be taken is closed with `state: <YYYY-MM-DD> — dismissed (<reason>)`.
  4. `backlog-check` checks every record (format, ids, `taken by` and `left by` naming real steps) and warns when three closed steps have left an open one.
  Then the fenced example (it must parse): `## Deferred`, a record line `- <id>-D<n> — <what the finding says, one line>`, and three field lines indented two spaces under it as the grammar says: `from:` with the backticked path `.superpowers/sdd/<plan>/branch-review.md`, `touches:` with the backticked path `.claude/tools/lib/deferred-rules.mjs` and `§5.12`, and `state: <YYYY-MM-DD> — open`. Finally change the commit sentence to "Commit the item, every item whose records changed, `.claude/backlog.md` and the ledger." Keep every word `step-unit-text.test.mjs` needs.
- [ ] **Step 4: Run** the test file, `step-unit-text.test.mjs`, then the full check; all pass, preflight shows no `missing-path` for the example (its paths exist or contain `<`).
- [ ] **Step 5: Commit** with message `feat(step): close-out writes deferred records and applies taken and left (S25)`.

### Task 6: The planner records taken or left for every record its plan meets

**Files:**
- Modify: `.claude/agents/planner.md`
- Test: `.claude/tools/tests/step-deferred-text.test.mjs` (extend)

**Interfaces:**
- Consumes: Task 5's test helpers; `planDeferred` (Task 4); the matching rule (Task 3, Owner decisions).
- Produces: in `planner.md`, a **Deferred records.** paragraph after **Plan format.** and before **Split proposal format.**, with a fenced `~~~text` example starting `## Deferred records`; the **Plan format.** bullet that lists the sections gains `## Deferred records` between `## Review Focus` and `### Context`.

- [ ] **Step 1: Write the failing tests:**
  - `planner.md` has the **Deferred records.** paragraph between **Plan format.** and **Split proposal format.**; it names `.claude/backlog/items/`, `## Deferred`, `— open`, `**Files:**`, `directory`, `§`, `taken`, `left`, `- none`, `validate-plan`, and says the planner never edits item files (close-out applies the lines);
  - its fenced `~~~text` block starts `## Deferred records`; `planDeferred(fillDeferred(block))` gives `present: true`, no problems, at least one `taken` line with a task number and one `left` line with a reason;
  - the **Plan format.** paragraph names `## Deferred records` after `## Review Focus` and before `### Context`;
  - `planner.md` still has exactly one `output-contract:` line, unchanged.
- [ ] **Step 2: Run** the test file and see the new cases fail.
- [ ] **Step 3: Edit `planner.md`.** The paragraph says: after drafting every task's `**Files:**`, read the open records (the `## Deferred` sections in `.claude/backlog/items/`, records whose `state:` line ends `— open`); a record meets the plan when one of its `touches:` paths equals a Files path, shares its directory, or is a directory containing it (or the reverse), or one of its `§` sections equals or contains a section on the plan's `**Spec:**` line for the same spec; write `## Deferred records` after `## Review Focus` and before `### Context`, one line per meeting record, `- <id> — taken — Task <n>` (that task does the work) or `- <id> — left — <reason>`, or `- none`; a record that does not meet may still be taken; never edit item files: close-out applies the lines; `validate-plan` checks the section. Fenced example: `## Deferred records`, `- S18-D1 — taken — Task 2`, `- S18-D4 — left — <why this step does not take it>`. Amend the **Plan format.** bullet as Interfaces says.
- [ ] **Step 4: Run** the test file, then the full check; all pass.
- [ ] **Step 5: Commit** with message `feat(agents): the planner records taken or left for each deferred record its plan meets (S25)`.

### Task 7: The back-fill tool

**Files:**
- Create: `.claude/tools/lib/deferred-backfill.mjs`, `.claude/tools/deferred-backfill.mjs`
- Test: `.claude/tools/tests/deferred-backfill.test.mjs`, `.claude/tools/tests/deferred-backfill-cli.test.mjs`

**Interfaces:**
- Consumes: `parseDeferred`, `loadItems`, `loadRecords` (Task 1); `deferredFindings` (Task 2) in tests.
- Produces (pure, in `lib/deferred-backfill.mjs`):
  - `candidateLines(text)` → `{ selected: [{ line, text }], unselected: [{ line, text, reason }] }`. Rule (a): every line starting `- ` under a `## ` heading whose text matches `/carried|deferred/i` is selected, unless its text after `- ` and the source prefix `/^(?:branch|branch-fix-\d+|task-\d+|fix-\d+)\s*:\s*/` is `none` (any case). Rule (b): any other line that is not a heading, whose text after an optional `- ` does not start with `/Ruling\b/i`, where `/\bminors?\b/i` matches at index `i`, `/\b(?:deferred|carried)\b/i` matches somewhere, and a `:` occurs at or after `i`, is selected. Duplicates: a selected line whose key (text after `- ` and the source prefix, whitespace collapsed) equals an earlier one's moves to `unselected` with reason `duplicate of line <n>`. Every other line matching `/\b(?:deferred|carried)\b/i` is `unselected` with reason `not a deferred-finding line by the rule`.
  - `touchesOf(text, { files, spec })` → `{ paths, sections }`: each code span (strip a `#…` anchor, a `:<n>` or `:<n>-<m>` suffix and a leading `./`; skip if it has whitespace) and each bare token outside spans matching `/[A-Za-z0-9_.\/-]+\.(?:rs|mjs|js|ts|md|sh|json|toml|css|html|txt|py|yml|yaml)\b/` (line suffix stripped) is resolved: in `files` as is; a token ending `/` that some file starts with stays as is; a token with `/` resolves to the single file ending `/<token>`; a token without `/` to the single file whose basename equals it; anything else is dropped. Sections: each `/§\d+(?:\.\d+)*/` when `spec` is given. Unique, first-seen order.
  - `planBackfill({ items, loaded, ledgers, files, date })` → `{ writes: [{ file, id, lines }], placed: [{ id, ledger, line }], unplaced: [{ ledger, line, text, reason }], unselected: [{ ledger, line, text, reason }] }`, where `ledgers` is `[{ dir, text }]` for each `.superpowers/sdd/<dir>/progress.md`. The item for a ledger is the one item without parse errors whose `meta.plan` file stem equals `dir`; none → every selected line is unplaced, reason `no item claims this ledger`; the item `S9` → unplaced, reason `S9's item is never written`; an item whose `status` is not `closed` → unplaced, reason `<id> is not closed; its close-out writes its records` (this keeps the tool off S25's own ledger and any step in flight); an item that already holds a record not from back-fill → unplaced, reason `<id> already has close-out records`. A selected line already recorded (a back-fill record on that item whose `from.path` is `.superpowers/sdd/<dir>/progress.md` and `from.line` is the line) is skipped. New ids continue from the item's highest `n`. Each record's lines, in the grammar's form: the record line `- <id> — <what>` (`what` = the text after `- `, whitespace collapsed); `from:` as `back-fill — ` then the backticked path `.superpowers/sdd/<dir>/progress.md` then `:<line>`; `touches:` with the backticked paths and the sections, comma-separated, or `unknown`; `state: <date> — open`.
  - `insertRecords(itemText, lines)` → the item text with `lines` appended at the end of its `## Deferred` section (before the section's trailing blank lines), or, without one, a blank line, `## Deferred` and the lines at the end of the file; one trailing newline.
- Produces (CLI `.claude/tools/deferred-backfill.mjs [--write] [--report <file>] [--date YYYY-MM-DD] [--root <dir>]`): reads items, records, every `.superpowers/sdd/*/progress.md` under the root and the tracked file list (`git -C <root> ls-files` via `spawnSync`; failure: message on stderr, exit 2); prints `back-fill: <p> records on <k> items; <u> unplaced; <s> not selected` and one `  <id>: <n>` line per item written; with `--write` writes each item file through `insertRecords`; with `--report` writes a Markdown report (`# Back-fill report (S25)`, `## Placed` with per-item counts, `## Unplaced` and `## Not selected`, each line: `- `, the ledger path in backticks, `:<line> — <reason> — <text>`). `--date` defaults to today's UTC date. Exit 0; 2 on a usage error.

- [ ] **Step 1: Write the failing unit tests** in `deferred-backfill.test.mjs` with the Context sample lines as fixtures: rule (a) bullets selected and `task-8: none` skipped; rule (b) S10 line 25, S18 lines 45 and 53, S19 line 37 selected; the `1 minor deferred)` line and a `Ruling:` line unselected with the rule reason; the S23 duplicate pair keeps the first; `touchesOf` resolves a backticked full path, a bare `persist.rs` when unique in `files`, drops `SKILL.md` when two files share the basename, drops a path not in `files`, keeps `§5.12` only with `spec`; `planBackfill` numbers after existing ids, writes `unknown` when no touches resolve, marks a ledger no item claims, an S9 ledger, a ledger whose item is `built` or `in-progress`, and a ledger whose item already has a non-back-fill record unplaced with the reasons above, and is idempotent (feeding its own output back as `loaded` gives no writes); every written record parses with `parseDeferred` with no problems, and `deferredFindings` on the result gives no error when the ledger file exists; `insertRecords` with and without an existing section.
- [ ] **Step 2: Write the failing CLI test** in `deferred-backfill-cli.test.mjs`: a temp root (`git init -b main`, files added and committed as `backlog-cli.test.mjs` does) with two items, one claimed ledger and one unclaimed; the dry run prints the counts and changes no file; `--write --date 2026-11-25 --report r.md` writes the records and the report; `backlog-check.mjs --check --root <tmp>` then has no `deferred-` finding; a second `--write` prints `back-fill: 0 records` and changes nothing; `--date nope` exits 2.
- [ ] **Step 3: Run** both files and see them fail.
- [ ] **Step 4: Implement** the module (header comment: the rules above, "mechanical, nothing judged by meaning; lines it cannot place are reported, not guessed (spec §5.12)") and the CLI (header comment with usage and exit codes, and: "a one-off for ledgers written before S25; later steps get their records from /step close-out, never from this tool").
- [ ] **Step 5: Run** both files, then the full check; all pass.
- [ ] **Step 6: Commit** with message `feat(backlog): back-fill tool for deferred records from existing ledgers (S25)`.

### Task 8: Back-fill the existing ledgers

**Files:**
- Modify: the `## Deferred` sections of the item files under `.claude/backlog/items/` that the tool writes (expected: S1, S5, S10, S11, S12, S13, S14, S16, S17, S18, S19, S21, S22, S23, S24), `.claude/backlog.md` (regenerated)
- Create: `.superpowers/sdd/2026-11-25-deferred-records/backfill-report.md`
- Test: `node .claude/tools/backlog-check.mjs --check` and the full check

**Interfaces:**
- Consumes: the CLI (Task 7).
- Produces: the records, ids `<item>-D1` onward in ledger line order; the report; the counts in the task report.

- [ ] **Step 1: Dry run** `node .claude/tools/deferred-backfill.mjs --root /home/lestairon/projects/agent-world/.worktrees/S25-deferred-records` and compare its per-item counts with the Context table (93 on claimed ledgers, all of whose items are `closed`; 20 unplaced on the three unclaimed ones; plus this step's own ledger's candidate lines, unplaced because S25 is not closed). Any difference is explained in the report, not "fixed" by editing the rule.
- [ ] **Step 2: Write** with `node .claude/tools/deferred-backfill.mjs --write --date <today> --report .superpowers/sdd/2026-11-25-deferred-records/backfill-report.md --root /home/lestairon/projects/agent-world/.worktrees/S25-deferred-records`.
- [ ] **Step 3: Verify:** `git diff --stat` shows only item files (no `S9` item) and the report; every changed item file's diff is an added `## Deferred` section; `S24-D2`, `S24-D3` and `S24-D4` hold ledger lines 15, 16 and 17 (the plan's `## Deferred records` section depends on it; if not, say so in the report and the task report, so close-out applies the right ids). Add to the report a short note naming the known false positive (S5 line 50) and the three unclaimed ledgers.
- [ ] **Step 4: Run** `node .claude/tools/backlog-check.mjs --root /home/lestairon/projects/agent-world/.worktrees/S25-deferred-records` (write mode), then the full check; `backlog-check --check` exits 0 with no `deferred-` error.
- [ ] **Step 5: Commit** the item files, `.claude/backlog.md` and the report with message `chore(backlog): back-fill deferred records from the existing ledgers (S25)`.
