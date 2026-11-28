# A readable right-hand pane — design

**Date:** 2026-11-27 · **Status:** draft for owner approval · **Item:** S49 (new; S37 stays as it is) · **Delivers through:** `/step S49` · **Builds on:** `docs/superpowers/specs/2026-11-23-backlog-view-design.md` (the view), `docs/superpowers/specs/2026-11-24-pipeline-from-studies-design.md` §7.2 (the unit pane's rules: missing data never reads as a pass) · **Marks:** [owner] said by the owner; (proposal) the spec author's reading, not decided
**Stages:** plan, build, walk

## 1. Intent

The backlog view works. The owner can follow the work from it, and says so ([owner], 2026-11-27). What is left is how the right-hand pane reads. Agents read the same files whatever the page looks like, so the page is for people, and a person opens it to find out, in this order [owner]: what is happening now, what a step did, then the other details.

Today the pane shows agent-shaped text as it is. A task pane (S44/T3) opens with a title that ends in a record id, "why: not recorded", a ladder of pipeline words, and a History line about another task. A step pane (S44) opens with a 130-word "why" (the first sentence of the plan's Goal, which lists record ids), and a History list of about 25 lines. The pane restyles the text; it does not put the relevant part first or leave out what a person does not need. This step makes the pane read for a person, without changing any text an agent reads.

## 2. Goals, non-goals, anti-goals

**Goals**
- **Now.** With nothing selected, the right pane shows what is happening now: each step in flight, its current task out of the plan's tasks, that task's state, the step's cost so far, whether anything waits on the owner, and the time of its last recorded change (6.1).
- **What it did.** A step or task pane leads with a plain statement of what it is and what it did, and the state at a glance (6.2, 6.3).
- **Details behind folds.** Files, History, deferred records and links stay one click away and closed by default (6.3).
- **Plain words.** Pipeline vocabulary in the pane is shown as a person would say it, and ids become a quiet tag after the sentence (6.4).
- **Same look.** The pane keeps the application's own design (6.5).

**Non-goals**
- Changing what agents read: `paneText`, `--pane`, the plans, ledgers and item files (section 3).
- Leaner plan text, which is S37's subject. S37 is untouched.
- A line for people written by the planner or implementer. That is a later idea under study (section 9).
- A dollar figure. The ledger records tokens and seconds, never money.
- The tree on the left, the rules pane, and the file view's markdown rendering, beyond the shared look in 6.5.
- Editing anything from the page.

**Anti-goals** (a failure even if it works)
- A pane that reads well and says something the record does not: a reworded label that changes its meaning, or a guessed "why".
- Missing data that reads as good news. Each field with no recorded source reads "not recorded" (§7.2 of the pipeline spec); nothing is filled from a default.
- A change to `paneText` output, because the S19 and S48 acceptance re-runs score an answerer reading it, and a reworded text would move a measure that decides `SUMMARY_ROW`.

## 3. Constraints

1. **The text form is the agent surface and stays byte-identical.** `paneRows` and `paneText` in `.claude/tools/lib/unit-pane.mjs` produce each line's `text`; every line's `text`, every row's order and label, and every `--pane` output stay as they are, and the tests that pin them pass unedited. The row order (why, changed, safe) is pinned by S44's ruling.
2. **Structure is added beside the text, never in place of it.** The HTML needs to reword a line ("hard: pass") without parsing its own text, so a line or row may gain optional fields (for example a plain form and a list of ids) that `paneText` ignores. This touches `unit-pane.mjs`. (proposal; the other way is parsing the strings in `app.js`, which breaks on any wording change in the source.)
3. **Page code only otherwise:** `.claude/tools/backlog-view/static/app.js`, `static/style.css`, the `unit-pane.mjs` additions above, the view's route glue they need in `routes.mjs`, and their tests. No world code, no `SKILL.md`, no agent text, no item or ledger file edit beyond this step's own.
4. **The page stays local, read-only and dependency-free**: no framework, no external font or script, strings set through `textContent` (the existing `el()`).
5. **Every field names its source** (section 5). A field with no readable source shows "not recorded"; it is never hidden when hiding would read as "fine".
6. **Tests:** `node --test '.claude/tools/tests/*.test.mjs'` stays green. An added field is left off a line it does not apply to, so the tests that compare whole line objects (`unit-pane-rows.test.mjs`) pass unedited; where a test must change, the plan names it and the pinned literal, as S44's Task 1 did.

#### Rules
Group: the agent text stays as it is, and the page keeps the application's look.

- **R1 Agent text unchanged** · stage: build · [call]
  - When: any change in this step to `unit-pane.mjs`, `routes.mjs` or `app.js` (§3)
  - Never: change a line's `text`, a row's order or label, or any `--pane` output (§3.1; owner 2026-11-27)
  - Says: "The text form is the agent surface and stays byte-identical."
- **R2 Application's own look** · stage: build · [owner]
  - When: the pane gains any element, colour, spacing or type (§6.5)
  - Must: take it from the existing tokens and the schema's status colours (owner 2026-11-27)
  - Never: add a font, a palette or a component family (owner 2026-11-27)
  - Says: "The pane keeps the application's design; no new font, palette or component family."

## 4. Approaches

- **A. The page only.** Reorder, fold and reword what the record already holds; no change to any agent's text. Works on every step in the backlog today; a task's "why" falls back to its title. **Chosen by the owner, 2026-11-27.**
- **B. Writer side.** The planner and implementer write one plain "for people" line per task and the page leads with it. Best wording, but it changes four agents' text and validate-plan, helps future steps only, and adds words. Not chosen; kept as an idea under study (section 9).
- **C. Both.** The page falls back from the line to the title. Not chosen: it carries B's cost.

## 5. Sources the view reads (as they are today)

- **Tree nodes** (`/api/tree`, polled every 3 s): each step's and task's id, title and status, with the status labels, icons and colours from `schema.json`; the "in flight" badge for a step whose branch has a worktree.
- **Why lines.** A step's "why" is the first sentence of the plan's `**Goal:**` (`whyOf` in `lib/unit-record.mjs`); a task's is the first sentence of its `Produces:` line. Neither is the item's `why:` field. A plan with no such line gives "why: not recorded".
- **A task's History** is the ledger's History lines that name the task as a token (`T3` anywhere in the line) plus the task's attempts, rulings and fixes (`routes.mjs`, `taskRecord`). A line about another task that mentions this one therefore appears too.
- **Unit pane** (`/api/node`, `unit.rows`): rows `name`, `summary`, `ladder`, `changed`, `safe`, `history`, `deferred`, `links`, each with `lines` of `{ text, muted, link, files }`, built in `lib/unit-pane.mjs`. The `summary` row is hidden (`SUMMARY_ROW = false`) and shows one notice on a step pane.
- **A step's ledger** (`progress.md`, read by `lib/view-ledger.mjs` `readLedger`; for a step in flight, in its worktree): `Task N: complete` lines, cost rows (tokens and seconds per task, with unreadable rows counted), `## Attempts`, `## History` lines.
- **Item files:** `## Evidence`, `## Decisions`, `## Scope`, `split:`.

## 6. Design

The pane shows what is happening now first, then what a step or task is and did, then the other details.

### 6.1 Now (the default right pane)

When no node is selected the pane shows one block per step in flight, or "no step in flight". A step is in flight on the same test the tree's badge uses. A block holds:

| Field | Reads as | Source | When missing |
|---|---|---|---|
| Step | id, title, "in flight" | the tree node | (always present) |
| Task | "Task 4 of 7: <title>"; M counts the plan's live tasks (a superseded task is not counted, its replacements are); with every task complete it reads "All 7 tasks complete" and the step's own rung (built, branch review clean, merged) takes the State line | the plan's tasks, and `Task N: complete` lines; the first live task not complete | "not recorded" (no plan, or no readable task list) |
| State | the highest rung the task has reached, in plain words (6.4): "brief written", or "built, not yet review clean" (a task report exists and no complete line) | the task's ladder (`taskRung`: brief file, report file, complete line) | "not recorded" |
| Progress | one segment per task: done, current, to do | the same lines | omitted with the Task field |
| Waiting on you | what waits, in a sentence | the newest `owner stop` History line of the step when no History line of any kind follows it (a later line means work resumed), or the item's `split:` set with status planned (a split under review) | "none recorded". The wording is deliberate: other gates (an approval, a paid run's approval) leave no ledger line, so the page cannot say nothing waits |
| Spent so far | tokens and time, summed over the cost rows | `readLedger` cost | "not recorded"; a ledger with unreadable cost rows says how many |
| Last change | the date and time of the newest History line | `## History` | "not recorded" |

A missing value reads not recorded and is never filled from a default.

The state line never claims "being reviewed": the ladder has no signal for it (`check passes` has none of its own, and `review clean` is the complete line), and reading review files or markers is left for a later step (section 9). A task name opens its pane; the step name opens the step pane. (proposal) Now replaces the empty default and does not appear elsewhere; the step pane's own rows already show its state.

### 6.2 A task pane

Order of rows is unchanged (constraint 3.1). Inside them:
- **name.** The title as a sentence, with trailing ids such as "(S31-D20)" moved to a muted tag after it. The line "why:" (the `Produces:` sentence) shows when recorded; when none is, the line is left out (the title says what the task is, and nothing unsafe is implied by a missing why; the "not recorded" rule applies to state, not to prose).
- **ladder.** The rungs in plain words (6.4), the reached one marked.
- **changed.** The totals, then the commit subject lines folded under the totals as today.
- **safe.** One sentence per fact, in plain words (6.4).
- **history, deferred, links.** Closed by default (6.3). A task's History shows only the lines whose own unit is that task. The text-side filter in `routes.mjs` (any line naming the task) stays, because it feeds `paneText` (R1); the lines carry their unit as an added field, and the page filters on it.
- The brief's raw plan text (the `.body` below the rows) is folded under "The plan's text for this task", closed. It is agent input (Files, Interfaces, test code) and a person does not need it first.

### 6.3 A step pane

- **name.** The title and one line of what the step is for: the plan's Goal sentence (section 5), cut at its first clause, with ids moved to a muted tag, and the whole sentence behind "more". (proposal) 
- **What it did.** A list of the step's tasks, each as its plain title with its state, taken from the tree nodes the page already holds (no new read). This is the answer to "what did it do" for a step.
- **state.** The ladder and safe rows as pills in the existing badge style (6.5): merged, checks passed, world code untouched, and one line when a notice applies (the hidden-summary notice stays once, here).
- **Folds, closed:** Changed (totals visible, the 109-file list folded as today), History (its count in the summary line), Deferred records (their count), Links.
- **The rest of the pane** keeps its place: the header pairs stay as the small list under the rows; the item's own text (Scope, Evidence, Decisions) and the plan's raw text fold under "The item's text", closed; the rules tab and the errors and badges stay as they are. (proposal)

### 6.4 Plain words

The HTML shows a plain form beside each pipeline phrase; `text` keeps the original. The builder fixes the exact words. A plain form says what the original says and no more. The cases:
- Ladder rungs: briefed, committed, check passes, review clean, merged read as "brief written", "built", "checks pass", "reviewed, clean", "merged".
- Safe: "hard: pass" as "checks passed"; "hard: not run" as "checks not run"; "0 critical, 1 important, 2 minor" as "1 important and 2 minor findings"; "world code: none" as "no world code touched"; "pinned: none" as "no pinned value changed". Anything `not recorded` stays "not recorded".
- Ids (steps, tasks, records, review files) follow the sentence in a muted tag and keep their links.
- A word the plain form would change in meaning stays as the original.

### 6.5 The look

The pane keeps the application's design; no new font, palette or component family.
- **Type.** The pane chrome is the existing monospace at 13px. Sentences a person reads (the lead, what it did, the Now block) use the `.body` setting from S20-D3: the system sans, 14px, line-height 1.55, a reading width of 80ch or less.
- **Tokens.** Spacing `--s1` to `--s4` (2, 4, 8, 16 px), `--label` 12px, `--rule` #262a31, `--box` #2f343c, `--muted` #a9aeb7 (S47's ruling), links #6cb0ff, background #14161a, selected #26324a. No new colour for a state: statuses use `schema.json`'s icon and colour (planned #8b949e, in progress #58a6ff, built #a371f7, closed and done #3fb950, failed #f85149, warning #d29922).
- **State chips** reuse `.badge` (a small block of --label text on a status colour); the Now progress bar is one row of small blocks in the same colours.
- **Rhythm.** One divider (1px `--rule`) and one spacing (`--s3`) between sections, labels in the existing small-caps `unit-label`. The open page-polish records that touch the same rules are taken in this step: S44-D6 (`table.pairs` padding has no effect under `border-collapse`) and S44-D7 (no divider between the header pairs and the brief, and `.body` margin uses `--s4` where its neighbours use `--s3`).
- Folds use `details`, closed, with the count or total in the summary line, styled as `details.unit-more` is.
- At every width the page already supports, no text is clipped; long ids wrap inside their own element.

#### Rules
Group: a person reads what it is and what it did first, in plain words that say no more than the record, and a missing value is never good news.

- **R3 Reading order** · stage: build · [owner]
  - When: a person opens a step or task pane, or the pane with nothing selected (§6.1; §6.2; §6.3)
  - Must: show what is happening now, then what the step or task is and did and its state, before files, History, deferred records and links (owner 2026-11-27)
  - Says: "The pane shows what is happening now first, then what a step or task is and did, then the other details."
- **R4 Not recorded stays** · stage: build · [call]
  - When: a Now field or a state field in a pane has no readable source (§5; study: pipeline-from-studies §7.2)
  - Must: show "not recorded" (§6.1; study: pipeline-from-studies §7.2)
  - Never: fill it from a default, or hide it where hiding would read as fine (study: pipeline-from-studies §7.2)
  - Says: "A missing value reads not recorded and is never filled from a default."
- **R5 Plain form says no more** · stage: build · [call]
  - When: a pipeline phrase is shown in a plain form (§6.4)
  - Must: keep the original phrase when the plain form would change what it says (§6.4)
  - Never: show a plain form for a phrase whose meaning it widens or narrows (§6.4)
  - Says: "A plain form says what the original says and no more."

## 7. Testing and acceptance

- **Unit tests:** the id-stripping rule (title with and without a trailing id list, several ids, a parenthesis that is not ids); the plain-word table (each original maps to its form; an unknown phrase stays as it is; `not recorded` stays); Now's field rules (each field with its source present, absent and unreadable; "Task 4 of 7" with a superseded task; "no step in flight"); `paneText` and `--pane` output for the fixtures the repo already has, byte for byte.
- **Page tests** on the existing stand-in DOM (`backlog-view-static-page.test.mjs`): Now renders from sample data, a task pane's raw-plan fold is closed by default, a step pane's History is closed with its count, and S44-D9's two missing pins (`renderUnit(pane.unit, pane.kind)` and the closed-by-default `details`) are added.
- **The owner's walk** is the acceptance, as in S47: Now with S9 in flight, S44, S44/T3 and a step with an unreadable ledger row. The question: from the pane alone, could the owner say what is happening now and what the step did? The builder records the walk's answer on the item.
- The plan names the exact screenshots the builder takes (headless Chromium from the Playwright cache: `~/.cache/ms-playwright/chromium_headless_shell-*/`) for the three panes above, as evidence for the walk.

## 8. Left to the builder

- The exact plain words in 6.4, and where the plain form lives (a field on the line or a small table in `unit-pane.mjs`), within constraint 3.
- Whether Now's rows come from the same read as the step pane or a new route, and the "last change" form (a time or "4 minutes ago").
- The Now progress bar when a plan has more than about 12 tasks.
- The order and wording of the folds' summary lines.
- How the Goal sentence is cut at its first clause (section 6.3), and the length at which it is.

## 9. Later, not in this step

- A plain "for people" line per task written by the planner and implementer (approach B): worth a study after this step has been walked, since the page can then show where the fallback title is not enough. Under study, not decided.
- Reading `task-<n>-review.md` and the markers so Now can say "being reviewed" and which agent is working.
- Fixing the text-side History filter (any line naming a task) in `routes.mjs`, which changes `--pane` output and needs its own look at the S19 and S48 re-runs.
- Grouping the Changed files by area.
- A history of what Now showed (a timeline of a step's tasks).
