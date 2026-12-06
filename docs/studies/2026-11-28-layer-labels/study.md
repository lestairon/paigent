# Study: labels that show each layer

Date: 2026-11-28. Status: **under study**. This is an idea being studied, not a decision.
Backlog item: [agent-world:S52](../../../.claude/backlog/items/S52-layer-labels.md).

## Question

The owner, 2026-11-28 (floated, for study): "I was also thinking about changing the label
system so it's easier to differentiate each layer in a logical way."

What would a reader need to tell the layers apart (umbrella, step, part, task, and the things
under a unit), where is the layer unclear today, and which label scheme gives it at the lowest
cost to tools and history? The scheme might also become a public format if these tools are
open-sourced.

## Goals this serves

- Spec `2026-11-24-pipeline-from-studies-design.md` §1, the owner: "both humans and agents can
  navigate through their own paths, while both are linked in goals, progress". A label scheme has to
  serve two readers: a person scanning a page and an agent reading a brief.
- §5.1 "One unit, every level": a unit is an idea (umbrella), a step, a part or a task, and its
  "**id**, stable, never reused: the item id (`S19`), the part (`S9/P2`), the task (`S19/T3`)".
  The tree view exists to break an idea down into smaller scoped problems, so the layer a unit sits
  at is information a reader needs.
- The logic-layer study (`docs/studies/2026-11-24-logic-layer-plans/study.md`). Line 209: "Ids are
  only useful if they survive revisions … Ids would need to be append-only (retire, never reuse)."
  Line 189: spec-owned rule ids survive a split, and plan-owned ones would not. Its mock, which the
  owner liked and which was lost, showed rule ids in five views: a tree, a rule pane, a lifecycle
  flow with ids pinned on stages, a trace grid of tasks against rules, and an "always holds" band
  (lines 227–233). Each view joins on an id. Any scheme that renames ids breaks those joins.

## Method

- Every count comes from `scripts/id-inventory.mjs` (output in `data/id-inventory.json`,
  examples in `data/id-examples.json`), run on `main` at `b845015` plus the working tree.
  Compound forms are counted first and removed, so `S20-D3` counts once, not also as `S20`
  and `D3`. Tool tests are a separate corpus (`tools-tests`), because their fixture ids
  (`S90 P2`, `S99 T1`, `S77/T1`, `K9`, `T00`) are not ids in use.
- Readers and writers: `scripts/id-readers.mjs` (output in `data/id-readers.txt`) and
  `scripts/grep.mjs`, then a reading of each file named below. The shell's `rg`, `grep` and
  `find` are blocked by a hook in this environment, so every search is a node script.
- The tree comes from each item's `parent:` front matter.
- The counts are text matches. A bare `T3` or `D1` is counted wherever it appears, whatever it
  means, so the bare-letter rows are upper bounds.

## 1. Inventory: every id form, and where

| form | items | index | ledgers | plans | specs | studies | tools | tools-tests | skills | agents | commits |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `S<n>` | 2068 | 55 | 9217 | 2833 | 204 | 1912 | 53 | 1624 | 7 | 1 | 543 |
| `S<n>-D<n>` deferred record | 390 | 0 | 2395 | 1975 | 6 | 543 | 16 | 238 | 0 | 5 | 52 |
| `S<n>/T<n>` task (view id) | 8 | 0 | 243 | 47 | 3 | 98 | 1 | 59 | 0 | 0 | 1 |
| `S<n> T<n>` task (labels, subjects) | 3 | 0 | 213 | 104 | 1 | 172 | 0 | 41 | 0 | 0 | 84 |
| `S<n>/P<n>` part (alias) | 1 | 0 | 84 | 31 | 3 | 3 | 1 | 50 | 0 | 0 | 0 |
| `S<n> P<n>` part (in titles) | 17 | 15 | 63 | 8 | 0 | 7 | 0 | 6 | 0 | 0 | 14 |
| `S<n>-T<n>`, `S<n>-P<n>` (dash form) | 0 | 0 | 14 | 4 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| `S<n>-S<n>` (a range, not an id) | 0 | 0 | 15 | 4 | 0 | 12 | 0 | 0 | 0 | 0 | 4 |
| `S<n>/S<n>` (a pair, not an id) | 3 | 0 | 18 | 5 | 0 | 2 | 0 | 0 | 0 | 0 | 2 |
| `S<n> R<n>` | 0 | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 0 | 0 | 0 |
| `K<n>` criterion | 45 | 5 | 363 | 198 | 2 | 0 | 2 | 196 | 0 | 0 | 13 |
| bare `T<n>` | 73 | 0 | 2845 | 344 | 6 | 627 | 9 | 391 | 1 | 0 | 7 |
| bare `P<n>` | 119 | 0 | 468 | 473 | 3 | 333 | 2 | 104 | 3 | 5 | 7 |
| bare `D<n>` | 70 | 3 | 778 | 279 | 24 | 164 | 9 | 58 | 0 | 0 | 52 |
| bare `R<n>` spec rule | 8 | 0 | 713 | 326 | 37 | 203 | 18 | 310 | 0 | 14 | 31 |
| bare `I<n>` | 12 | 1 | 520 | 51 | 0 | 101 | 0 | 0 | 0 | 0 | 7 |
| bare `A<n>` | 1 | 0 | 91 | 32 | 0 | 131 | 4 | 9 | 2 | 0 | 2 |

Corpora: 56 item files, the index, 1,176 ledger files, 45 plans, 9 specs, 70 study files,
76 tool files and 190 tool test files, 2 skills, 4 agents, 882 commit subjects. The session
digest hook (`.claude/hooks/session-digest.sh`) holds no ids; it prints ids from
`backlog-check`.

Ids also live in **names**, which matters most for the options that change ids:

- item files `.claude/backlog/items/S<n>-<slug>.md` (52 steps, 4 criteria);
- branches `step/S<n>-<slug>` (34 local branches) and worktrees `.worktrees/S<n>-<slug>` (SKILL.md:144);
- the `--match .worktrees/<id>-<slug>` argument of `step-measures` and `close-measures`,
  which recover the id with `/(?:^|\/)(S\d+)-/` (close-measures.mjs:235);
- marker files `impl-T<n>-<try>.done` and `rev-T<n>-<try>.done` (SKILL.md:465), and
  `task-<N>-review.md` in ledgers (step-resume.mjs:74).

Ledger directories are named by plan date and slug (`.superpowers/sdd/2026-11-27-readable-pane/`),
not by id, so they carry no id.

The tree today: 52 steps, 28 at depth 1, 20 at depth 2, 4 at depth 3. Three are umbrellas:
agent-world:S20 (13 children, `split:`), agent-world:S33 (4 children, `split:`, itself a child of agent-world:S20) and agent-world:S34
(7 children, **no** `split:`; they name `parent: S34` directly). The deepest path is
agent-world:S20 › agent-world:S33 › agent-world:S43 (and agent-world:S44, agent-world:S45, agent-world:S46).

## 2. Readers and writers of ids

| where | what it reads or writes | form |
|---|---|---|
| `lib/backlog-parse.mjs`, `lib/backlog-rules.mjs` | `id` and `parent:`; duplicate-id, bad-parent, parent-cycle, umbrella rules. An umbrella is derived: "A step that other steps name as parent is an umbrella" (backlog-rules.mjs:93). There is no umbrella kind. | opaque string |
| `lib/backlog-order.mjs` | parent chains for order keys (`75.1`) | `parent:` |
| `lib/backlog-render.mjs` `renderIndex` | the index table `id, kind, status, title, plan`: no parent, no depth; umbrellas listed as `step` | flat |
| `lib/backlog-render.mjs` `renderSummary` | the digest: `current: S50 …`, `next: S51 …` | flat |
| `lib/backlog-write-item.mjs` | close walk-up along `parent:` | `parent:` |
| `lib/deferred-records.mjs` (RECORD), `lib/plan-deferred.mjs` (ID), `backlog-write.mjs:193` | `- <item>-D<n> — <what>`; item part `[A-Za-z][A-Za-z0-9]*` | `S20-D3` |
| `lib/backlog-write-deferred.mjs`, `lib/deferred-backfill.mjs`, `lib/deferred-rules.mjs` | write and number records, D1..Dn without gaps | `S20-D3` |
| `lib/view-tree.mjs` | node ids `<step>/P<n>` (line 95), `<step>/P<n>/<k>` outlines (112), `<step>/T<n>` (145), `<id>@<file>` for a duplicate id (188); part aliases `S20/P1 → S21` | `/` path |
| `lib/view-rules.mjs` | `<step>/rules`, `<step>/rules/<section>`, `<step>/rules/R<n>` | `/` path |
| `lib/view-deferred.mjs` | `deferred/<group key>/S20-D3` | `/` path, record id last |
| `backlog-view/static/app.js` | the tree row shows bare `node.id` (line 115); `pathTo` and `crumbLabel` (226–243) build the breadcrumb `S20 › S33 › S44 › T3`; `ID_TOKEN` (331) peels id groups off titles | `›` display |
| `backlog-view/routes.mjs`, `lib/unit-pane.mjs` | a part alias answers with its item's pane; the pane prints "also agent-world:S20/P1" | alias |
| `lib/spawn-label.mjs` | `^S(\d+) T(\d+) (implement|review|…)`, `^S(\d+) (plan|branch review…)`; fallback `\bT(\d+)\b`, `\bS(\d+)\b` | `S44 T8 implement` |
| `lib/task-commits.mjs` | task of a commit: `\bT(\d+)\b`, `Task (\d+)`, `task-(\d+)` | bare `T<n>` |
| `close-measures.mjs`, `step-measures.mjs` | id from the worktree path `(S\d+)-`; `### Task (\d+)` in plans | `S<n>-` |
| `lib/ledger-blocks.mjs`, `lib/ledger-derive.mjs`, `lib/ledger-measures.mjs`, `lib/step-quality.mjs`, `lib/resume-digest.mjs`, `step-resume.mjs` | Attempts rows `| T<n> |`, History lines `T<n> fix 2`, `T<n> report lost`, `Task N: complete`, `-T<n>-` marker stems | bare `T<n>` within one ledger |
| `lib/spec-rules.mjs`, `lib/plan-trace.mjs`, `lib/rules-pane.mjs` | `R<n>`, one sequence per spec; `rule: R<n>` tags on findings | bare `R<n>`, scoped by file |
| `context-pack.mjs`, `validate-plan.mjs`, `lib/rule-scope.mjs` | `parent:` and the parent's `split:`; the child inherits the parent's `spec:` (context-pack.mjs:59) | `parent:` |
| `.claude/skills/step/SKILL.md` | spawn labels `S<id> T<n> <kind>` (49–53), worktree and branch names (144), record form `<id>-D<n>` (595), History and Attempts forms with `T<n>` | mixed |
| `.claude/agents/planner.md` | `**Backlog item:** <id>`; records `S18-D1 — taken — Task 2` | flat |
| commit subjects | `S40 T2: …` (75 subjects), `S<n>: …` (55), `backlog(S<n>): …` (47), `… Task <n>` (156); `S44/T3` once | mixed |

What each reader would need under each option:

| reader | A path ids | B letter per layer | C + D path and role on display |
|---|---|---|---|
| backlog-parse, backlog-rules, backlog-order | accept dotted ids; derive `parent:` from the id or check that they agree | accept `U`/`T` prefixes; re-key on every split | none |
| deferred-records, plan-deferred, backlog-write `--dismiss` | widen `[A-Za-z][A-Za-z0-9]*` to dots, plus the old form | accept the new prefixes, plus the old form | none |
| close-measures, step-measures (`(S\d+)-`) | new regex, plus the old form | new prefixes, plus the old form | none |
| spawn-label, task-commits | new forms, plus the old forms | new prefixes, plus the old forms | none (phase 2 adds the `S43/T2` label form) |
| view-tree, view-rules, view-deferred, routes, unit-pane | node ids change; old hashes break | the same | none |
| app.js `ID_TOKEN`, tree row | new token forms | new prefixes | the row gains a role tag |
| renderIndex, renderSummary | ids change | ids change | gain parent and role |
| plan-rules, validate-plan, split-rules (`**Backlog item:**`) | dotted ids (split-rules already allows `.`) | new prefixes | none: all three read only the first word |
| ledger readers (`T<n>` within one ledger) | none | none | none |
| SKILL.md, planner.md text | every form | every form | the brief header line; phase 2: labels |
| item files, branches, worktrees | rename on every move | rename on every split | none |

Three facts from this table decide much of what follows.

1. **The record grammar accepts only an alphanumeric item id.** `deferred-records.mjs`,
   `plan-deferred.mjs` and `backlog-write.mjs:193` all match `[A-Za-z][A-Za-z0-9]*`. A dotted
   id such as `S20.1.2` fails all three. `close-measures` would read no id from
   `.worktrees/S20.1.2-slug`, because `(S\d+)-` needs the dash right after the digits.
2. **The dot already means two things.** It separates order keys (`75.1`, SKILL.md:215) and spec
   sections (`§5.1`; deferred-match.mjs:18 compares dot-separated parts). A path id would give it
   a third meaning.
3. **The slash is already the view's path separator.** Task `S44/T3`, part `S9/P2`, outline
   `S9/P2/<k>`, rules `S49/rules/R3`, deferred `deferred/<key>/S20-D3`. In that last form the
   record id is the last segment and holds no slash.

**What must keep reading forever.** History cannot be renamed: 882 commit subjects, 34 step
branches, closed ledgers (9,217 `S<n>` and 2,395 `S<n>-D<n>` mentions), merged plans and
transcripts. Every reader above that sees history (`task-commits`, `spawn-label`,
`close-measures`, the deferred parsers, the ledger readers) must keep accepting today's forms,
whatever is chosen.

## 3. What a reader needs, and where the layer is unclear today

A person needs to see, at a glance and without opening a file, what a unit sits under, and
whether it is an umbrella (it holds other steps), a step (it holds tasks) or a task. An agent
needs the same once per brief, not on every mention. Its work is scoped to one unit and its
parent's spec, and it reads `parent:` already (`context-pack`, `validate-plan`).

Where the layer is unclear today, with real cases:

- **The digest.** `current: S50 Check the model routing against its reversal triggers`. Nothing
  says agent-world:S50 is one of agent-world:S34's seven children, or that agent-world:S34 is still open because of it.
- **The index.** agent-world:S20, agent-world:S33 and agent-world:S43 are all `| step |`. The only hint that agent-world:S20 and agent-world:S33 are
  umbrellas is an empty `plan` cell, which agent-world:S37, agent-world:S38, agent-world:S50 and agent-world:S51 also have, for other reasons.
- **Paths written by hand into titles.** 15 index titles carry `(S20 P1)` … `(S33 P4)`. That is
  a person patching the missing path into the title. It is inconsistent: agent-world:S32 is agent-world:S20's child but
  not a part, so its title has no hint, and none of agent-world:S34's seven children have one.
- **Three or four spellings of one thing.** A part is `S20 P1` (titles), `S20/P1` (the view's
  alias) and `S9-P1` (old ledgers). A task is `S44/T3` (view), `S44 T8` (labels and subjects),
  `S7-T1` (old ledgers), `Task 3` and bare `T3`.
- **One character, several meanings.** `-` is a record (`S20-D3`), a range (`S1-S5`, `S43-S46`)
  and the old task form (`S7-T1`). `/` is a task, a part, a pair (`S13/S14`, `S37/S38`) and a
  view node path.
- **Bare letters that collide.** `D1` is a record number and the v0-D1 milestone (agent-world:S5 "v0-D1
  economy", agent-world:S6 "D1 conversation fixes and gate"). `I3` is a study row and "I3 end check" in agent-world:S15's
  title. `T<n>` is a task, and in the
  logic-layer study "T = task review".
- **Rules are not owned by a step.** agent-world:S20, agent-world:S33, agent-world:S43 and agent-world:S44 all name the same `spec:`
  (`2026-11-24-pipeline-from-studies-design.md`), so `R3` under agent-world:S43 and `R3` under agent-world:S20 are one
  rule. A step-keyed form such as `S43/R3` would give one rule several ids. Meanwhile the view's
  `S43/rules/R3` and `S20/rules/R3` are two nodes for that same rule.
- **What already works.** Inside the page, the breadcrumb shows the path. The owner chose it on
  2026-11-27 (agent-world:S47 evidence: "owner chose a path breadcrumb"): `pathTo` walks the tree and
  `crumbLabel` shortens `S44/T3` to `T3` under `S44`. The tree's indentation also shows depth.
  But the tree row itself prints a bare id, with the same icon for an umbrella and a step.

## 4. The options compared

**A. Path ids** (`S20.13.1` for agent-world:S43). Spec §5.1 already rules this out as an id: "**id**, stable,
never reused". The record grammar, `close-measures` and the order and section dots all break (§2
facts 1–2). It also renames items when their place changes. agent-world:S32 was added under agent-world:S20 without
being a part. agent-world:S33's four parts became agent-world:S43–agent-world:S46 when agent-world:S33 split. Under A, each of those moves renames
an item, and every reference already written to it goes stale. Migration: 56 item files,
branches and worktrees, every writer, and a permanent old-to-new map for 9,000+ history mentions.
As a public format it is the WBS-style numbering that renumbers on every restructure. Not
recommended.

**B. A letter per layer** (U umbrella, S step, T task). A layer is a role that changes, not a
property fixed when the item is made. agent-world:S33 was planned as a step and became an umbrella when it
split. agent-world:S34 became one when children named it. Either way the id changes at the moment the unit is
most referenced. `T` already means "task within a plan". Every `^S(\d+)` reader
(`spawn-label`, `close-measures`, `ID_TOKEN` in app.js) would need a new alternative. A
variant that fixes the letter at creation is what exists today (`S` steps, `K` criteria), and it
shows no layer. Not recommended.

**C. Stable ids, the path shown where an id is displayed** (`S20 › S33 › S43`), with one
grammar for the things under a unit. It is half built: the page's breadcrumb already does it, from
`parent:`. What is missing is every other display surface. Its costs, tested:

- *Raw ids stay flat in commit subjects, briefs and `touches:` lines.* True, and acceptable.
  Those are machine joins (`task-commits`, `spawn-label`, the deferred parsers), and the path
  can always be derived from `parent:`. Writing paths into them would freeze a path that may
  change later, which is A's flaw in another place.
- *Paths get long at depth.* At today's maximum depth of 3, a path is at most `S20 › S33 › S43`
  (15 characters). The breadcrumb already shortens children (`T3` under `S44`). Index and digest
  rows can show only the parent (`S33 › S43`), with the full path in the pane.
- *Token cost for agents.* Plans hold 2,833 `S<n>` mentions over 45 plans, about 63 a plan. Mean
  extra depth over today's 52 steps is (20×1 + 4×2)/52 ≈ 0.54 segments. At an estimated 2–4 tokens
  a segment (`›` is U+203A, three UTF-8 bytes; not measured with a tokenizer), a path on every
  mention would add roughly 70–140 tokens a plan. That is small, but it is clutter with no gain:
  the agent's scope comes from `parent:`, not from re-reading the path. So paths go once in the
  brief header, not on every mention.

**D (added). A role label beside the id.** Show what a unit *is* in words or a glyph, derived
from the tree: `umbrella` (a step that other steps name as parent), `step`, `part` (proposed),
`task`. This is the part of B that works. The role is not in the id, so it can change without
renaming anything. It is computed where `backlog-rules` already finds umbrellas. It also answers
the index's "all are step" problem directly.

| | A path ids | B letter per layer | C path on display | D role label |
|---|---|---|---|---|
| stable under moves and splits | no | no | yes | yes |
| shows the layer to a person | yes | partly (role, not place) | place | role |
| shows it to an agent | in every mention | in every mention | once, in the brief header | once |
| breaks tools | record grammar, close-measures, `^S` readers | every `^S` reader, `ID_TOKEN` | none (display only) | none |
| breaks history | all of it; needs a map | all of it; needs a map | nothing | nothing |
| migration | 56 renames, writers, map | 56 renames, writers, map | 3–4 display surfaces | the same surfaces |
| public format | renumbering is a trap | role-in-id is a trap | ids opaque, tree in `parent:` | the role is derived |

As a **public format**, C + D is the one that can be documented in a few lines and needs no
migration when a project restructures. Ids are an opaque prefix and a number, never reused. The
tree lives in `parent:`. Sub-units are `<unit>/<letter><n>`. Rules belong to specs. The role and
the path are what tools display, not what anyone writes.

## 5. Recommended design (under study)

**Ids (unchanged, now written down as the format):**

- Item: `<prefix><n>`, one global sequence per prefix, never reused, never renamed: `S43`,
  `K2`. The layer is not in the id.
- Tree: `parent:` in front matter (step under step), `tests:` (step under criterion).
- Under a unit, for **new text**, one form: `<unit>/<letter><n>`. Tasks `S43/T2` (already the
  view's id), parts `S20/P1` (already the alias). Bare `T2` stays allowed only inside a file
  that belongs to one step (its plan, its ledger, its own History and Attempts lines), where the
  step is implied.
- Deferred records keep `S20-D3`. Changing them to `S20/D3` would churn 390 item lines, the three
  record parsers (`deferred-records`, `plan-deferred`, `backlog-write`), and the page's `ID_TOKEN`,
  which has `-D\d+` but no `/D` alternative. It is the one exception, and the format names it as
  one.
- Spec rules: `R<n>`, scoped to their spec. Where a rule is cited outside its spec, write the spec
  with it (`R3 (pipeline-from-studies)`), never a step (`S43/R3`). A child inherits its parent's
  spec, so a step-keyed form would give one rule several names.
- Study row letters (`I<n>`, `A<n>`, `M<n>`, `F<n>`) stay local to the study that defines them,
  and are not part of the format.

**Display (new):**

| surface | today | proposed |
|---|---|---|
| index (`renderIndex`) | `| S43 | step | closed | Cost readers and measures (S33 P1) | … |` | `kind` stays the stored field (backlog-rules.mjs:58 accepts only `step` or `criterion`), and two derived columns are added: `| S43 | step | S33 | step | closed | …` and `| S33 | step | S20 | umbrella | closed | …` (id, kind, parent, role, status). Showing the role under `kind` would invite someone to write `kind: umbrella`, which fails the check. |
| digest (`renderSummary`) | `current: S50 Check the model routing …` | `current: S34 › S50 Check the model routing …` (the parent only, or the full path at depth ≤ 3) |
| tree row (app.js:115) | `S43` and the step icon | `S43`, plus a muted role tag on umbrellas (`umbrella · 4`); depth stays as indentation |
| breadcrumb | `S20 › S33 › S43` | unchanged (built in agent-world:S47) |
| unit pane head | the id, the title, "also agent-world:S33/P1" | unchanged; the path line is the breadcrumb above it |
| brief and plan header | `**Backlog item:** S43` | `**Backlog item:** S43 (S20 › S33 › S43)`, once. This is safe: `plan-rules` (`backlogId`, "first word after the label"), `validate-plan.mjs:62` (`(\S+)`) and `split-rules.mjs:47` all read only the first word. |
| titles | `(S20 P1)` written by hand; agent-world:S49's `splitIds` and `ID_TOKEN` (app.js:328–356) peel it off into a muted tag | no longer needed for new children. The parent column and the pane's "also agent-world:S20/P1" show it. Old titles stay as they are (they are history). |

**Migration path:**

1. *Display only* (one small step, no format change): `renderIndex` gains the parent column and
   the role (one fixture in `backlog-write.test.mjs` and the index tests). No code parses the index
   beyond the `index-stale` comparison. `/step` reads its row order (SKILL.md:117), and new columns
   leave the order as it is. `renderSummary` gains the parent.
   The tree row gains the umbrella tag. The planner and the brief headers name the path once. No id
   changes, no history touched, every reader unchanged.
2. *Writers converge* (optional, owner's call, Q2): new commit subjects and spawn labels use
   `S43/T2`. `spawn-label` and `task-commits` accept both forms. `spawn-label`'s `TASK_FORM` needs
   the slash as an alternative. `task-commits` already matches `\bT(\d+)\b` in either form.
   SKILL.md lines 49–53 change. Old forms keep reading forever.
3. *Document the format*: one page for outside users (ids, `parent:`, the sub-unit grammar, the
   `-D` exception, rules per spec, role and path derived). Do this with the open-source decision,
   not before.

**Cost:** phase 1 touches `lib/backlog-render.mjs`, `backlog-view/static/app.js` (one row
function), the planner and `/step` brief header text, and their tests. That is about one step of
3–5 tasks, with no migration. Phase 2 is two regexes and five SKILL.md lines. Neither renames a
file, a branch or a record.

## 6. Open questions for the owner

1. **Is the layer you want to see the *place* (what it sits under) or the *role* (umbrella, step,
   task)?** Recommendation: both, C for place and D for role, each as its own derived column or tag,
   never in the stored `kind:`. They cost the same surfaces, and the index needs the role most.
2. **Unify new task references on `S43/T2` (commit subjects, spawn labels), retiring `S43 T2` for
   new writes?** Recommendation: yes, in phase 2. It is one form per thing, it is the view's id,
   and `git log --grep S43/T2` finds it. Old subjects keep reading.
3. **Keep `S20-D3` for deferred records as the named exception?** Recommendation: yes. The
   rename would churn 390 item lines, three parsers and the page's `ID_TOKEN`, for no gain in
   seeing layers.
4. **Should the index show the full path or the parent only?** Recommendation: the parent only.
   The table is read across a row; the breadcrumb gives the full path where it matters.
5. **Stop writing `(S20 P1)` into new child titles?** Recommendation: yes, once the index has a
   parent column. Note that this changes the pane: agent-world:S49 shows that group as a muted tag beside the
   title, and new children would no longer have one. The alias "also agent-world:S20/P1" in the pane keeps the
   part number visible.
6. **Rule citations across specs: `R3 (pipeline-from-studies)`, or should the view stop making
   `<step>/rules/R3` nodes under each child of a shared spec?** Recommendation: the citation form
   now. Leave the view's per-step rule nodes for a later step, because they also carry the part's
   scope (`scope: §…` badge).
7. **Write the public format now or with the open-source decision?** Recommendation: with that
   decision. Phase 1 needs no written format, and a format written early tends to freeze choices
   that phase 2 may still change.

## Files

- `scripts/id-inventory.mjs`: counts id forms per corpus (`--examples` for samples).
- `scripts/id-readers.mjs`: lines in tools, hooks, skills and agents that build or parse ids.
- `scripts/grep.mjs`: plain-text search used for the reader table.
- `data/id-inventory.json`, `data/id-examples.json`, `data/id-readers.txt`: their outputs at
  `b845015`.
