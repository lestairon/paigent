# agent-pipeline

The development pipeline extracted from agent-world on 2026-12-06 (tag
framework-extraction-point there). Local only for now: no remote.

- Backlog: `.claude/backlog/`, ids prefixed F. Check: `node .claude/tools/backlog-check.mjs --check`.
- Cross-repo references: an item lists dependencies in frontmatter as
  `depends: [F2, agent-world:S90]`, and its evidence may cite `repo:ID`. A bare
  id must name an item here (`unknown-dependency`, `self-dependency`). A sibling
  repo resolves at `../<repo>` beside the main checkout: when it is absent the
  check warns `xref-unchecked`; when it is present without the id the check
  fails with `xref-unknown`. A `repo:id` naming this repo must name an item
  here (`xref-unknown`).
- Tests: `node --test '.claude/core/tests/*.test.mjs'` and `node --test '.claude/tools/tests/*.test.mjs'`.
- Layout: the core (backlog checker and writer, plan validator, their libs) is
  `.claude/core/`; the adapter is hooks, agents, skills and `.claude/tools/`. The
  old CLI paths `.claude/tools/{backlog-check,backlog-write,validate-plan}.mjs` are shims.
- Pinned self: hooks run from this main checkout, and steps change files in
  worktrees, so a change in progress never runs the pipeline it changes. Until
  F3 gives a real pinned install, `main` is the pinned release.
- Install: `node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force]`
  copies the framework files (manifest `.claude/framework.json`) from a git ref
  into a project and writes `.claude/framework.lock.json` (source, ref, commit,
  files). `node .claude/tools/install.mjs sync <target> [--ref <ref>]` updates
  and removes files by that lock. It never touches the backlog, `settings.json`
  or anything outside `.claude/`: wiring the hooks in `settings.json` is the
  project's to do (init prints the hook lines).
- Preflight reports two missing paths, rules/prompts.md and
  rules/pure-crates.md. Both are agent-world rules (prompt caps, pure
  Rust crates) that cannot touch an F step: name them and go on. Track B removes
  the clauses that cite them.
- Agent-world-specific parts (paid-run and cargo gates) came over with the
  history and are removed in track B, not here.
