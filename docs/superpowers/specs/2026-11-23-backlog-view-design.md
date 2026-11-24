# Backlog view — design

**Date:** 2026-11-23 · **Status:** draft for owner approval · **Delivers through:** `/step`, as a new backlog step

## 1. Intent

The owner is losing track of the work: many small parts, spread over backlog
items, plans, step ledgers, run notes and worktrees. Today the only overview is
the flat table in `.claude/backlog.md`. This tool is one local page, always
current, that shows the work as a tree (criteria → steps → tasks) and, for the
node you click, its contents and the files it links to.

It is the first half of a larger idea (breaking a complex idea into parts and
watching it in the same tree); see section 9. This step builds only the
read-only view.

## 2. Goals, non-goals, anti-goals

**Goals**
- A tree: each criterion, the steps that test it, and each step's plan tasks,
  with status, and cost where the ledger records it.
- A contents pane: the clicked node's item text (frontmatter, Evidence,
  Decisions, Open questions) and the files it links to (spec, plan, run notes,
  ledger `progress.md`), rendered as markdown.
- Current without a manual refresh: the page picks up a changed file within a
  few seconds.
- Steps in flight: a step whose branch has a worktree shows that worktree's
  item, plan and ledger, before the merge.
- The node kinds and their links are declared in a schema file, not hardcoded,
  so a later kind (an idea and its parts) is a schema addition.
- Every node has a stable id.

**Non-goals**
- Editing anything from the page (section 9 sketches the future).
- Idea nodes and decomposition (the later step "C").
- Publishing the page anywhere; it is local only.
- Git or worktree cleanup (owner ruled it out, 2026-11-23).
- Replacing `backlog-check` or its index table.

**Anti-goals** (a failure even if it works)
- The view and `backlog-check` disagree about an item. Both must read items
  through the same parser.
- The tool writes anything into the repo, or runs git commands that change
  state.
- It can serve a secret or a file outside the project: any `.env*`, anything
  under `~/projects/agent-world-data`, anything outside the repo root and its
  in-flight worktrees (6.5).
- It loads anything from the network (CDN fonts, scripts) or listens beyond
  `127.0.0.1`.

## 3. Constraints

- Node 24, no dependencies, no build step, plain ES modules, like
  `.claude/tools/*.mjs`.
- Lives in `.claude/tools/backlog-view/`; its pure logic goes in
  `.claude/tools/lib/` next to `backlog-parse.mjs`, so it is testable without IO.
- Tests in `.claude/tools/tests/*.test.mjs`, run by the project's tool-test
  command `node --test '.claude/tools/tests/*.test.mjs'`.
- Items are parsed with `parseItem` from `.claude/tools/lib/backlog-parse.mjs`;
  that module is not changed except to export a helper the view needs, with its
  tests kept passing.
- Safe during a paid run: it runs no cargo and touches no `target/`.
- Split into focused modules (owner preference), not one large file.

## 4. Approaches

1. **Node server next to the backlog tools (chosen by the owner).** Reuses the
   item parser, so the view cannot disagree with `backlog-check`; live through
   polling; tested like the other tools. Cost: a small markdown renderer of its
   own, since there are no dependencies.
2. **A Python server copied from `tools/worlds-live`.** Familiar shape, but a
   second item parser that would drift from `backlog-check`. Dropped.
3. **A generated static HTML file.** Simplest, nothing running, but not live and
   blind to an in-flight worktree until regenerated. Dropped.

## 5. Sources the view reads (as they are today)

- **Items:** `.claude/backlog/items/*.md`. Frontmatter keys `id, title, kind
  (step|criterion), status, order`, optional `spec, plan, branch, commit,
  tests: [K…]`. Body sections `## Evidence`, `## Decisions`, `## Open
  questions`; `parseItem` returns `{file, meta, evidence, decisions, errors}`
  (evidence lines carry their markdown links).
- **Plans:** `docs/superpowers/plans/<date>-<slug>.md`, named by the item's
  `plan:`. Tasks are `### Task N: <title>` headings; the header has
  `**Goal:**`, `**Spec:**`, `**Backlog item:**`.
- **Ledgers:** `.superpowers/sdd/<plan basename>/`. `progress.md` has a cost
  table (`| step | agent | model | tokens | duration |`, rows like `| T1 |
  implementer | opus | 68,022 | 946 s |`) and prose lines such as
  `- Task 1: complete (…)`. Older ledgers do not all follow this shape.
- **Worktrees:** `git worktree list --porcelain` (read-only). A worktree on
  branch `step/<id>-<slug>` belongs to item `<id>`.

## 6. Design

### 6.1 The schema

One JSON file, `.claude/tools/backlog-view/schema.json`, declares:
- **node kinds**: where nodes come from (a glob of item files filtered by
  `kind`, or "tasks of the plan a step names"), which field is the id, the
  title and the status, and the status values with their display (icon,
  colour);
- **edges**: how a node attaches to a parent (a step under each criterion in
  its `tests`; a task under its step);
- **linked files**: which fields name files to show in the contents pane
  (`spec`, `plan`, evidence links, the ledger's `progress.md`). Evidence
  and decision lines often name files in backticks rather than as markdown
  links (S11–S16, K4); both count. **(my call)** The backtick extraction is a
  new exported helper in `backlog-parse.mjs` (repo-relative paths only), so
  the view and the backlog tools share one parser. The ledger directory is the
  plan's basename under `.superpowers/sdd/`, or the directory whose
  `plan-path` file names the plan (S4's ledger is `.superpowers/sdd/v0-c/`).

The loader validates the schema at start and refuses to run on an invalid one
with a clear message. The schema only describes data that exists; extending it
to a new source type (e.g. idea files) may need a small new source reader, and
that is acceptable.

### 6.2 The tree

- Roots are criteria, by `order`. Steps hang under each criterion they
  test. A step that tests two criteria appears under both, with the same id;
  selecting it highlights both places.
- Steps that test no criterion sit under a root group "Not linked to a
  criterion" (today: most closed steps).
- A step's children are its plan's tasks, numbered as in the plan. Task status
  and cost are read from the ledger where it can be read. Where it cannot:
  tasks of a `closed` step show "done" (the step's merge is on `main`, so its
  tasks are done) **(my call)**; otherwise "unknown". Cost the ledger does not
  attribute to one task shows as unknown, never split or estimated.
- Node ids: the item id for items (`S9`, `K4`); `<step id>/T<N>` for tasks.
- An item with parse errors still appears, with an error badge and the errors
  in its pane, so a broken file is visible, not hidden.

### 6.3 Steps in flight

When a worktree is on `step/<id>-*` and the item on `main` is missing or
not `closed`, the view reads that item, its plan and its ledger from the
worktree, and marks the node "in flight · <worktree path>". This includes the
normal case where `/step` created the item inside the worktree and `main` has
no copy yet: the item is added as a node and placed by the branch copy's
`tests:`. Criteria always come from `main`. **(my call)** If two worktrees
match the same id, the one whose branch tip is newest wins and the node shows a
warning badge naming both. Otherwise everything is read from `main`'s
checkout (the repo root). Worktrees on other branches are ignored.

### 6.4 The contents pane

For the selected node: the item's frontmatter as a small header, then its
sections, then tabs or links for each linked file. Files render through the
tool's own markdown renderer (headings, paragraphs, lists, tables, fenced code,
inline code, links, emphasis). Raw HTML in a file is shown as text, never
injected. A link inside rendered content to another repo file opens it in the
pane if it is servable (6.5).

### 6.5 What the server may read

**(my call)** The server serves a regular text file when, after resolving
symlinks, it lies inside the repo root or an in-flight worktree **and** under
one of these directories: `.claude/backlog/`, `docs/`, `bench/`,
`.superpowers/`, `crates/`, `prompts/`, `scripts/`. Refused always: any
name starting `.env`, `.git/`, `target/`, anything outside those roots, and
files over a size cap (builder picks, about 1 MB). This lets links inside a
rendered plan or ledger open in the pane (6.4), which a first-hop-only rule
would refuse for most links. Items are read in full; other files on request.

### 6.6 Staying current

The server rebuilds the tree when a source file's mtime has changed (items,
named plans, ledgers, the worktree list), at most once per request. The page
asks for the tree every few seconds with the last version tag and re-renders
only on change, keeping the selected node and expanded branches.

### 6.7 Running it

`node .claude/tools/backlog-view/server.mjs [--port N] [--root <repo>]`,
binding `127.0.0.1` only, printing its URL. Stopped with Ctrl-C or by Claude
Code's background-task stop. No pid files or logs written into the repo.

## 7. Testing

- Pure modules (schema loader, tree builder, plan task reader, ledger reader,
  markdown renderer, path allowlist) get unit tests on fixture text.
- One server test: start on a free port against a temp fixture repo, fetch the
  tree and one file, and confirm a request for `.env` and for a path outside
  the root is refused.
- **(my call)** The tree builder's agreement with the backlog tools is tested
  on a fixture repo: every item becomes one node with the status
  `renderIndex` shows for it. Against the real repo this is a one-off check
  at the step's close-out, recorded as evidence, not a test (a live-repo test
  would change as items change).

## 8. Left to the builder

- The look of the page (layout, colours, icons), within: tree left, contents
  right, readable in a dark terminal-adjacent browser tab.
- The default port (not 8787, which worlds-live uses).
- The poll interval (a few seconds) and the version tag's form.
- The schema's exact JSON shape, within 6.1.
- How tolerant the ledger reader is of older ledger shapes, as long as what it
  cannot read shows as "unknown".

## 9. Later, not in this step: working in the tree

Under study, not decided. The page would gain a draft area of its own (one
file per idea, e.g. `.claude/ideas/<slug>.md`) as a new node kind in the
schema. The owner could add an idea, add parts, mark a part as a leaf or as
needing a split, ask Claude to split a part (with a check for overlap and gaps
shown on the node), and mark a leaf ready to become a step. The page would
write only to that draft area; turning a leaf into a backlog item would go
through Claude and the pipeline, which commits it. This step prepares for that
only through stable node ids, the schema, and a read-only server that a later
step can give one narrowly scoped write route.
