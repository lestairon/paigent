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
- Install: `node .claude/tools/install.mjs init <target> [--source <dir>] [--ref <ref>] [--force] [--harness opencode] [--model <tier>=<provider/model>]`
  copies the framework files (manifest `.claude/framework.json`) from a git ref
  into a project and writes `.claude/framework.lock.json` (source, ref, commit,
  files, and harness and model overrides when set). `node .claude/tools/install.mjs sync <target> [--ref <ref>] [--harness opencode] [--model <tier>=<provider/model>]` updates
  and removes files by that lock. It never touches the backlog, `settings.json`
  or anything outside `.claude/`, except the generated OpenCode files: with --harness opencode, or a lock that records it, it also writes the .opencode agents, commands and plugins directories (one agent per role and tier, the step command, the plugin), lists those files in the lock and regenerates or removes them on sync. Wiring the hooks in `settings.json` is the
  project's to do (init prints the session-digest and read-log lines for `settings.json`, and says guard-write-scope.sh is wired per agent in its frontmatter with the directories it may write).
- Try it: `examples/toy/` is a sample project and `docs/quickstart.md` takes it from a copy to one item merged with `/step`; `.claude/tools/tests/toy-example.test.mjs` runs the quickstart's shell block.
- Artifact paths: an optional project file .claude/paths.json (`{ "plans", "specs", "ledger" }`, each optional) sets the plans, specs and ledger directories, defaults docs/superpowers/plans, docs/superpowers/specs, .superpowers/sdd; it is not in the manifest, and agent frontmatter names them as `@plans`, `@specs`, `@ledger`.
- Generic: the shipped set (manifest `.claude/framework.json`) names no
  project-specific term (`shipped-generic.test.mjs`). Guarded scope, the paths
  that get the saboteur and the one-lane-at-a-time rule, comes from an optional
  `.claude/rules/guarded-scope.md`; none when absent.
