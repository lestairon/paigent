# Pipeline From Studies Split Proposal

**Backlog item:** S20
**Spec:** docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md
**Version:** 1

## Why split

The spec itself expects a split (its header: "one new step the planner is expected to split (S18)"), and the owner asked for the whole approved spec to be built. Split clauses that apply to the whole:

- **Different responsibilities.** The work spans backlog ordering (5.10), ledger records and readers (5.4, 5.8, 5.9), agent text for the unit (5.1–5.7, 5.11), deferred records (5.12), lanes (8.4–8.9), read ahead (8.1–8.3), harness hooks (9), rules in specs and plans (6), views (7) and measurement (10).
- **One part must merge before another can start.** 5.10 is urgent: it must merge before S9's split is approved in another session, or S9's children are numbered the old way. It goes first and alone (P1, no dependencies); every other root part depends on P1. The view parts need the rule parser (P9) and the ledger readers (P2); the agent text writes the formats P2 reads.
- **Size.** Built whole it would be about 75 tasks, far past about 10.

No part touches economy code (ledger, Spark, prices) or world code; no part runs cargo. No part edits `.claude/tools/lib/split-rules.mjs` or the proposal format (spec §3 and §11: not until S9's split-pilot marks are recorded); P1 changes only how children are numbered (`/step` 2.10), which 5.10 allows.

**Shared file.** Most parts edit `.claude/skills/step/SKILL.md`, which on its own would be the "same files" do-not-split clause. Each part edits a different section of it (P1: 1.2 and 2.10; P2: History writes; P3: Measures; P4: sections 4 and 6; P5: close-out; P6: 2.10 `parallel:` and 7; P8: section 4 read ahead), and the dependency edges merge them in sequence, so no two parts edit it at once. The parts are tested apart: each has its own tool tests or, for text, the first step that runs it (spec 5.9, 8.9).

**Order** (dependency order; the spec's §11 suggestion, adjusted so readers land before the text that writes to them): P1 order; P2 ledger blocks; P3 measures (early, so S9's children are measured); P4 unit agent text; P5 deferred records; P6 lanes (before S9's first lane pair); P7 settings and hooks; P8 read ahead; P9 rules; P10 sources and rules pane; P11 unit pane.

**Two things the approval commit must do, or P1 cannot start** (for the orchestrator at `/step` 2.10):

1. Children created at this approval are numbered under the old rule (S20 is order 95, so 96, 97, … 106; K1 sits at 110, so no clash). P1 converts them to positions 1 … 11 in its own merge.
2. `/step` 1.2 refuses an item when any step with a lower `order` is not `closed` and the item gives no `parallel:`. S9 (order 75) is `planned`, and 2.10 copies only `spec` and `tests` to children, so S20's `parallel:` reason does not reach them. Spec §11 says the reason is "inherited by its children": the approval commit must write a `parallel:` line onto every child, or P1 is blocked by the very step it has to beat. The same line also clears `two-in-progress` once S9's children are in progress. Because `/step` 1.2 and `two-in-progress` check only that `parallel:` is present, never its text, the line must say what it admits: `parallel: "runs beside S9 only (S20's reason: pipeline tooling and text only; no world code and no file S9 touches); S20's children run one at a time in dependency order, P1 first"`. The orchestrator must not start a sibling while an earlier sibling (in dependency order) is open; P1 runs alone.

## Parts

### P1: Order as position

**Covers:** §5.10
**Depends on:** none
**Tasks (estimate):** 6
**Responsibility:** How `order:` is assigned to children and how every reader sorts by the derived key.
**Rule check:** Own responsibility (backlog ordering in tooling and `/step` 2.10); must merge before the others and before S9's split is approved (owner, urgent), the "one part must merge before another can start" clause; edits `/step` sections 1.2 and 2.10 only; no economy code. 6 tasks, inside 5–10.
**Becomes:** S21
**Task outline:**
- Order-key function in `.claude/tools/lib/` (chain of orders from the root, compared number by number, id tie-break) with unit tests
- Warning tier in `backlog-check` findings (reported, exit stays 0) with CLI tests
- Duplicate-order rules: error on two siblings or two top-level items with the same `order:`, warning on duplicates already present when this lands
- Every reader uses the key: `backlog-render` index and digest, `view-tree` sort, with existing tests kept green
- `/step` 1.2 compares keys (a child inherits its parent's place) and 2.10 numbers children 1, 2, 3 … in dependency order
- Convert every existing child on `main` except S9's (S20's own siblings) to positions, regenerate the index, full check green

### P2: Ledger blocks and their readers

**Covers:** §5.4, §5.8, §5.9
**Depends on:** P1
**Tasks (estimate):** 7
**Responsibility:** The new `progress.md` blocks (`## Summary`, `## Attempts`, `## History`, `superseded`), their pure readers, the roll-up ladder and the digest's History line.
**Rule check:** Code in `lib/view-ledger.mjs` and the digest, plus the `/step` text that writes History lines; one responsibility (ledger records); depends on P1 by the owner's "first and alone"; no economy code. 7 tasks.
**Becomes:** S22
**Task outline:**
- Block formats fixed in the `view-ledger.mjs` header comment; parser for `## Summary` with tests
- Parser for `## Attempts` rows (`task | try | kind | fault | prep | why`) with tests, cost table untouched
- Parser for `## History` lines and the `Task N: superseded by M, K` rung, old ledgers read as today
- Ladder and roll-up pure functions (lowest live rung, counts, dropped and superseded excluded) with tests
- Digest: an in-flight step's line gains its last `## History` line, git-free, inside 8 lines and 10 s
- `/step` text: the orchestrator writes a History line per event (plan revision, fix, escalation, re-specify or split, prep discarded, catch-up, owner stop) and commits each plan revision on its own
- Full-suite check and a fixture old ledger plus a new ledger read end to end

### P3: Step measures

**Covers:** §10
**Depends on:** P1, P2
**Tasks (estimate):** 6
**Responsibility:** The read-only `step-measures.mjs` tool and the `## Measures` record each `/step` writes.
**Rule check:** Own responsibility (measurement); needs P2's `## Attempts` reader; early so S9's children are measured (spec §11); no economy code. 6 tasks.
**Becomes:** S23
**Task outline:**
- `step-measures.mjs` skeleton: time window and ledger in, numbers only out, never transcript content
- Per-turn usage and cache re-writes by cause from subagent transcripts, fixture tests
- Counts from `## Attempts` and reviews (attempts by kind, fault sources, findings with rule ids)
- Settle the batching study's "0 logged" question (did those scripts call `edit`, `write` or `file`)
- `/step` text: `## Measures` block in `progress.md`, one `## Evidence` line on the item, the owner's "could you follow this step from its unit pane?" question; S19's pending measure as the first entry
- Record the text-in-force commit and run the tool once on a closed step as a smoke check

### P4: The unit in agent text

**Covers:** §5.1, §5.2, §5.3, §5.5, §5.6, §5.7, §5.11
**Depends on:** P2
**Tasks (estimate):** 8
**Responsibility:** What implementers, reviewers and the `/step` orchestrator write and read for a unit: summary, hard/soft checks, fault, attempts, the cap fallback, fix rounds folded into the unit.
**Rule check:** Agent and skill text only (`implementer.md`, `reviewer.md`, `/step` sections 4 and 6); writes to the formats P2 reads, so it depends on P2; no economy code. 8 tasks.
**Becomes:** S24
**Task outline:**
- Implementer contract gains the five-line `summary` on every status, with the S18-trial writer rules for `open:` and `did:`
- Reviewer: `check: hard|soft` tag on every finding, `changes_requested` whenever the full check did not end `EXIT=0`, the `fault` field
- Reviewer checks the summary before any sibling reads it; wrong `safe:`/`open:` is important; corrected summary is the one passed on
- `/step` section 4: the orchestrator reads the full check's exit before accepting a verdict (hard checks always block)
- `/step` section 4: `## Attempts` rows per spawn, fix-round implementers read their task's rows and the reviewed sibling summaries first
- `/step` section 4: the fix-round cap fallback (re-specify or split as a plan revision, one per task, recorded in Decisions, Attempts and History)
- Fix rounds fold into the unit: the fix implementer writes a summary per corrected task, one collapsed History line per fix
- `/step` section 6 close-out writes the step's `## Summary` after the last fix

### P5: Deferred records

**Covers:** §5.12
**Depends on:** P1
**Tasks (estimate):** 7
**Responsibility:** Deferred and carried findings as `<item>-D<n>` records under `## Deferred`, checked, handed to planners and back-filled.
**Rule check:** Backlog parsing and checking plus `/step` and planner text, one responsibility (deferred records); reuses P1's warning tier, so it depends on P1; no economy code. 7 tasks.
**Becomes:** S25
**Task outline:**
- Parse `## Deferred` records (id, `from:`, `touches:`, `rule:`, `state:` dated) in `backlog-parse.mjs` with tests
- `backlog-check`: error on a malformed record or dangling `taken by`, never-reused ids
- `backlog-check` warning: an open record left by three closed steps touching its paths
- Exact grouping helper (shared path prefix, spec section, rule id) as a pure function with tests
- `/step` close-out writes records from the branch review's minors and the carried list; taking one sets `state:` in the close-out commit
- Planner text: handed open records whose `touches:` meet its files, records each "taken" or "left" in the plan
- Back-fill: convert the existing ledgers' carried and deferred lines into records on their items, "from back-fill"; unplaced lines listed in the report

### P6: Lanes

**Covers:** §8.4, §8.5, §8.6, §8.7, §8.8, §8.9
**Depends on:** P2, P4
**Tasks (estimate):** 6
**Responsibility:** Two sibling children of one split running at once in their own worktrees, with catch-up before merge.
**Rule check:** Mostly `/step` text (sections 1, 2.10, 7) and `backlog-rules` fixtures; must merge before S9's first lane pair starts (spec §11), separately from read-ahead (spec 8.1); catch-up writes History (P2) and reads the other lane's summary (P4); no economy code. 6 tasks.
**Becomes:** S26
**Task outline:**
- `backlog-rules` fixtures: two children with `parallel:` admitted, one without refused
- `/step` 2.10: an owner-named pair gets `parallel: <reason>` (pair, shared files, merge order) on both children in the approval commit; the one-off for umbrellas approved earlier
- Worktrees and builds: one worktree and target dir per child; procedure to measure two concurrent full checks once, with the lock only if needed
- Lane rules in `/step`: one economy or saboteur-scope lane at a time, a paid-run part runs alone, named persona/context cap rises
- `/step` catch-up before section 7: merge `main` in (no rebase), re-measure pins, regenerate files and the index, full check, scoped reviewer with the other lane's summary, saboteur if in scope, repeat if `main` moved; economy pin moves stop for the owner
- Two in flight: section 7 checks the catch-up base is `main`'s tip; stops needing the owner presented together; the S9 pilot recorded as "the first eligible pair"

### P7: Settings and hooks

**Covers:** §9
**Depends on:** P1
**Tasks (estimate):** 6
**Responsibility:** Correct the auto-mode description and the search gate (as owner-applied proposals) and enforce "no cargo in a live run's worktree" with a project hook.
**Rule check:** Own responsibility (harness settings and hooks); independent of the unit work; global files are only proposed, never edited; no economy code. 6 tasks.
**Becomes:** S27
**Task outline:**
- Cargo-in-run-worktree hook: segment splitter reuse from `lib/paid-run.mjs`, decision function with tests (deny, allow, no marker, bad marker ask, dead pid ask)
- Hook script in `.claude/hooks/` and its `PreToolUse` Bash entry in `.claude/settings.json`
- Search-gate fix as a proposed diff with test cases (every segment checked, git/gh exemption per segment), for the owner to apply
- Candidate project-level `autoMode.environment` text for agent-world and the two-line owner procedure
- Owner check stop: the owner tries the project setting; the result is recorded as evidence and decides the global-text proposal
- Hand the owner the two proposed global changes (search-gate diff, auto-mode text) with paths, and record each owner answer on the item; full check

### P8: Read ahead

**Covers:** §8.1, §8.2, §8.3
**Depends on:** P2, P4
**Tasks (estimate):** 5
**Responsibility:** A read-only preparer reads for task N+1 while task N is reviewed, and its notes' fate is recorded.
**Rule check:** New agent file plus `/step` section 4 text; lands after lanes (spec §11) and is not piloted on a lane pair; uses `## Attempts` `prep` (P2) and reviewed summaries (P4); no economy code. 5 tasks.
**Becomes:** S28
**Task outline:**
- `.claude/agents/preparer.md` (sonnet, read-only tools) and its prompt; notes in the scratchpad
- `/step` section 4: spawn the preparer for N+1 with reviewer N in one message; skip when N or N+1 is in saboteur scope
- `/step`: implementer N+1 starts fresh with the notes path; notes copied as `task-<N+1>-prep.md`; every preparer spawn is a cost row
- Fate rules: `used`, `stale` (with the N..N' diff), `discarded` on a pinned-value change or plan revision, in `## Attempts` `prep`
- Brief amendment when a reviewed summary contradicts a later brief (a plan revision, notes discarded)

### P9: Rules in specs and plans

**Covers:** §6
**Depends on:** P4
**Tasks (estimate):** 9
**Responsibility:** The `#### Rules` block format, its spec checks, the plan's trace and readings, and who writes them.
**Rule check:** Validator code (`validate-plan`, `plan-rules`) plus planner/reviewer text and a `.claude/rules/` file; all checks key on "the spec has rules", so old plans validate unchanged; `rule:` sits beside P4's `check:` tag; never edits `split-rules.mjs` or the proposal format; no economy code. 9 tasks.
**Becomes:** S29
**Task outline:**
- Parse `#### Rules` blocks and the `**Stages:**` header (fences skipped) as a pure function with tests
- `validate-plan --rules <spec>`: `rule-format`, `rule-stage`, `rule-id` (retired keeps its id), `rule-quote`
- Plan parsing of `### Rule trace` and `### Readings`
- Plan checks: `trace-missing`, `trace-task`, `trace-unknown`, `trace-untraced`, `reading-id`
- Scope for a child step: the optional `covers:` item field or the parent's `split:` plus part number (a reading recorded), read without editing `split-rules.mjs`
- Compatibility tests: a spec without rules and its plans validate as today; every existing plan and proposal passes unedited
- Authoring guidance file in `.claude/rules/` (quantifiers, Says quoted exactly, retire never delete)
- Planner text: trace and readings when the spec has rules; rulings against an `[owner]` rule stop the step (spec §14)
- Reviewer text: `rule:` tag on every finding and trace-truth findings

### P10: Unit and rule sources, rules pane

**Covers:** §7.1, §7.3
**Depends on:** P2, P9
**Tasks (estimate):** 7
**Responsibility:** The view's `unit-record` and `spec-rules` source types, the schema kinds, and the rules pane with its Rules, Flow and Trace tabs.
**Rule check:** Backlog view code only (`lib/view-*.mjs`, `backlog-view/`, `schema.json`); reads P2's ledger readers and P9's rule parser; read-only S17 allowlist kept; no economy code. 7 tasks.
**Becomes:** S30
**Task outline:**
- `schema.json`: `rules`, `rule-group`, `rule` kinds, the `retired` status and edges, additively, with schema tests
- `spec-rules` source: rules nodes under steps whose spec has rules, scoped to a child's covered sections
- `unit-record` source: per-unit fields from item, plan, ledger (step worktree in flight, else `main`) and git
- An approved part and its child item are one unit (part id kept as an alias)
- Rules tab: collapsed groups with summaries, rule pane with clauses, Says, stage, tracing tasks, readings, findings
- Flow tab (stages as boxes, rule pins, `always` band) and Trace tab (tasks by groups, unmarked untraced rules)
- Tree-builder fixtures: a step with rules, a child scoped by Covers, a retired rule, a step without rules (S17 agreement test passes)

### P11: Unit pane and deferred view

**Covers:** §7.2, §7.4, §7.5
**Depends on:** P4, P5, P10
**Tasks (estimate):** 8
**Responsibility:** The unit pane for every node, the deferred node, fix waves folded into tasks, and the key shown.
**Rule check:** Backlog view code plus one read-only git call; reads P10's sources, P4's summaries and P5's records; carries the spec 10.1 acceptance re-run because it builds 7.2; no economy code. 8 tasks.
**Becomes:** S31
**Task outline:**
- Pane data pure functions: ladder, safe?, changed, history merge order, on an old and a new ledger
- Read-only `git log --numstat <base>..<tip>` call in `backlog-view/git.mjs`, header comment updated, fixture-repo test
- Assembled summary row: reviewed five lines, Decisions in scope, open findings and carried minors overriding, open questions
- Pane rendering in S17's style: name, why, summary, ladder, safe?, changed, history, links to the agent view; "not recorded" for missing data
- Fix waves fold into the tasks they touched (by files named, else the step); one History line per fix; no fix-wave nodes
- Deferred node: open records grouped by path prefix, spec section, rule (multi-group marked); each item's pane lists its own
- Children shown with the derived key (`95.3`); no-writes test kept
- Acceptance re-run of the S18 trial on S19 (spec 10.1): 7 of 10, no misleading `open`/`safe`, no M5 loss, judged by a reviewer who did not build the briefs; on failure the summary row is hidden and the failure recorded

## Coverage

- §1 — not work — intent and the owner's framing
- §2 — not work — goals, non-goals and anti-goals; guidance
- §3 — not work — constraints every part's plan carries
- §4 — not work — approaches considered; the unit model was chosen
- §5.1 — P4
- §5.2 — P4
- §5.3 — P4
- §5.4 — P2
- §5.5 — P4
- §5.6 — P4
- §5.7 — P4
- §5.8 — P2
- §5.9 — P2
- §5.10 — P1
- §5.11 — P4
- §5.12 — P5
- §6 — P9
- §7.1 — P10
- §7.2 — P11
- §7.3 — P10
- §7.4 — P11
- §7.5 — P11
- §8.1 — P8
- §8.2 — P8
- §8.3 — P8
- §8.4 — P6
- §8.5 — P6
- §8.6 — P6
- §8.7 — P6
- §8.8 — P6
- §8.9 — P6
- §9 — P7
- §10 — P3
- §11 — not work — order and S9 guidance to the planner and orchestrator, applied in Why split
- §12 — not work — study options not yet taken; later steps
- §13 — not work — left to each child's builder
- §14 — not work — builder check answers, carried into the parts' plans as readings

### Context

Every child planner starts here, then reads its covered sections of the spec (`docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md`, approved 2026-11-24). Facts below were read on 2026-11-24 from the S20 worktree (branched from `main` at cd6bf25).

**Item S20** (`.claude/backlog/items/S20-pipeline-from-studies.md`): `order: 95`, `status: planned`, `parallel: "pipeline tooling and text only (.claude/tools, .claude/agents, .claude/skills, .claude/backlog); no world code and no file S9 touches"`. Decisions: spec approved 2026-11-24 (order values generated on creation as positions, 5.10; fix rounds fold into the unit, 5.11; deferred findings become records with a view, 5.12 and 7.5); ruling that S20 runs alongside S9 under the `parallel:` reason, and S9's one-off lane `parallel:` is the S9 session's.

**Constraints for every part** (spec §3, owner): tooling only, dependency-free Node in `.claude/tools/`, tests in `.claude/tools/tests/*.test.mjs` (run with `node --test '.claude/tools/tests/*.test.mjs'`); changes to `validate-plan`, `plan-rules`, `split-rules`, `backlog-rules` and the view are additive, existing plans, proposals, items, ledgers and tests pass unedited; the ledger's cost table header stays exactly `| step | agent | model | tokens | duration |`; the view reads only through `lib/view-paths.mjs`; global files (`~/.claude/`) are only proposed as diffs; never touch `.worktrees/S9-*` or S9's item; never read `.env`; no cargo, no world code.

**P1 (order as position).** Facts on `main` today:

- No item has a `parent:` line (a grep for `^parent:` over `.claude/backlog/items/` matched nothing). By the time P1 is planned, S20's own children exist on `main` (old-rule orders 96 …); P1's planner must re-grep then. S9's children may exist too if its split was approved meanwhile: converting them is out of scope (the owner or the S9 session renumbers them). S9's children under the old rule are distinct siblings (76 …), so the new sibling-duplicate check passes on them as they are.
- Top-level orders: S1 10, S2 20, S3 30, S4 40, S5 50, S6 55, S7 57, S8 60, S10 62, S11 64, S12 65, S13 66, S14 68, S15 69, S16 70, S17 71, S18 72, S9 75, S19 90, S20 95, K1 110, K2 120, K3 130, K4 140. No duplicate today.
- `backlog-check` has no warning severity: every finding is `{ id, rule, message }` and any finding exits 1 under `--check`. The "warns, not errors, on existing duplicates" clause therefore makes a warning tier part of P1. The plan must settle (as a reading) how a git-free check tells an existing duplicate from a new one; P5 reuses the tier.
- `order` stays an integer in frontmatter (positions fit); the key is derived, never stored.

`backlog-parse.mjs` (order is required and must be an integer):

~~~js
const REQUIRED = ['id', 'title', 'kind', 'status', 'order']
  if (meta.order !== undefined) {
    if (/^-?\d+$/.test(String(meta.order))) meta.order = Number(meta.order)
    else errors.push(`order must be an integer, got "${meta.order}"`)
  }
~~~

`backlog-render.mjs` (index and digest sort):

~~~js
const ordered = (items, kind) =>
  valid(items)
    .filter((it) => it.meta.kind === kind)
    .sort((a, b) => a.meta.order - b.meta.order)
~~~

`view-tree.mjs` (tree sort):

~~~js
const orderKey = (v) => (Number.isFinite(v) ? v : Infinity)
// Sorts nodes by their item's order (none last), then by id.
const byOrderThenId = (orders) => (a, b) =>
  orderKey(orders.get(a)) - orderKey(orders.get(b)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
~~~

`backlog-rules.mjs` (findings shape):

~~~js
export function checkItems(items, facts) {
  const findings = []
  const add = (id, rule, message) => findings.push({ id, rule, message })
~~~

`/step` (`.claude/skills/step/SKILL.md`) section 1.2:

~~~text
2. Stop and report if the item has no `spec` or the spec file is missing; if any
   step with a lower `order` is not `closed` and this item gives no `parallel:`
   reason (the step named by this item's `parent:` does not count: it is the
   umbrella this child belongs to); if a plan already claims it (an item `plan:`
   field, or a file in `docs/superpowers/plans/` whose `**Backlog item:**` is this
   id; a split proposal, a file ending in `-split.md`, is not a plan); or if
   `git branch --list 'step/<id>-*'` or `git worktree list` shows one in flight,
   unless item 3 applies.
~~~

`/step` section 2.10, the numbering P1 changes:

~~~text
10. **Approval** (an explicit owner yes that names a version; anything less is
   a revision). In the worktree, on the branch:
   - for each part not dropped, in dependency order, create
     `.claude/backlog/items/<new id>-<slug>.md` with the next free `S` id (never
     a dotted id): `kind: step`, `status: planned`, `parent: <id>`, the parent's
     `spec` and `tests`, `order` the parent's order + 1, + 2, … in dependency
     order (if a later step already holds one of those numbers, leave it and
     say so in the report), an `## Evidence` line
     `- <date> — split from <id>, part P<n> of [<proposal path>](<proposal path>) v<N>`,
     an empty `## Decisions`, and a `## Scope` section naming the part's covers;
~~~

**P2 (ledger blocks).** `lib/view-ledger.mjs` header, which every new block must leave working:

~~~js
// Cost: table rows after a "| step | agent | model | tokens | duration |" header, up to the next
//   line starting with "#". Prose lines between rows and the separator row are skipped. A step cell
//   exactly T<n> attributes the row to task n; other step cells are ignored. Tokens are a
//   comma-grouped integer, seconds read as "<n> s" at the start of the duration cell. Rows sum per
//   task; one unreadable row makes that task's entry null (unknown).
~~~

The SessionStart digest (`.claude/hooks/session-digest.sh`) budget:

~~~text
# --summary prints at most 8 lines, runs no git, writes nothing and exits 0.
# After the digest, preflight.mjs --quiet adds at most 3 lines, and only when
# the configuration has a stale reference; it writes nothing. The timeouts
# (5s + 3s) sum to less than the hook's 10s limit in settings.json.
~~~

`backlog-check.mjs --summary` is documented as "at most 8 lines, no git, no writes, always exit 0"; the History line must keep that.

**P7 (settings and hooks).** Project `.claude/settings.json` today has one SessionStart hook (`session-digest.sh`, timeout 10) and one PreToolUse Bash hook (`paid-run-gate.sh`, timeout 5); `.claude/hooks/` holds `guard-write-scope.sh`, `paid-run-gate.sh`, `session-digest.sh`. The command splitter to reuse is `lib/paid-run.mjs`; the run marker is read with `run-marker.mjs where`.

**P9 (rules).** `lib/split-rules.mjs` treats only `## N.` and `### N.M` headings as coverage units (`specSections`), which is why rules blocks are level-4 headings. A child's covered sections can be read with its exported `parseProposal` (read-only use; the file is not edited).

**P11 (unit pane).** It builds 7.2, so it carries spec 10.1's acceptance re-run, even though §10 is P3's: the re-run needs the assembled pane.

**Tooling files today** (`.claude/tools/`): `backlog-check.mjs`, `validate-plan.mjs`, `preflight.mjs`, `run-marker.mjs`, `backlog-view/` (`git.mjs`, `routes.mjs`, `server.mjs`, `snapshot.mjs`), `lib/` (`backlog-load`, `backlog-parse`, `backlog-render`, `backlog-rules`, `paid-run`, `plan-rules`, `preflight-rules`, `split-rules`, `view-ledger`, `view-markdown`, `view-paths`, `view-schema`, `view-tree`, `view-worktrees`).
