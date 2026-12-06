### Task 1: Write the track A, B and D items and regenerate the index
**Files:**
- Create (26 files):
  - `.claude/backlog/items/F8-track-a-prove-the-pipeline.md`
  - `.claude/backlog/items/F9-the-pipeline-beats-a-plain.md`
  - `.claude/backlog/items/F10-define-the-baseline-protocol.md`
  - `.claude/backlog/items/F11-run-the-baseline-on-at.md`
  - `.claude/backlog/items/F12-measure-status-within-the-first.md`
  - `.claude/backlog/items/F13-trial-on-a-second-different.md`
  - `.claude/backlog/items/F14-self-grading-audit.md`
  - `.claude/backlog/items/F15-move-step-control-flow-into.md`
  - `.claude/backlog/items/F16-check-summary-fidelity.md`
  - `.claude/backlog/items/F17-measure-time-spent-waiting-on.md`
  - `.claude/backlog/items/F18-ablation-no-saboteur.md`
  - `.claude/backlog/items/F19-ablation-no-forwarded-excerpts.md`
  - `.claude/backlog/items/F20-upgrade-the-brief.md`
  - `.claude/backlog/items/F21-track-b-open-source-release.md`
  - `.claude/backlog/items/F22-bootstrap-the-research-repo-m6.md`
  - `.claude/backlog/items/F23-split-the-core-from-the.md`
  - `.claude/backlog/items/F24-remove-project-specific-parts.md`
  - `.claude/backlog/items/F25-toy-example-repo-and-a.md`
  - `.claude/backlog/items/F26-write-the-readme.md`
  - `.claude/backlog/items/F27-a-stranger-can-run-the.md`
  - `.claude/backlog/items/F28-publish-and-announce.md`
  - `.claude/backlog/items/F29-track-d-research-write-up.md`
  - `.claude/backlog/items/F30-pick-a-venue.md`
  - `.claude/backlog/items/F31-draft-the-report.md`
  - `.claude/backlog/items/F32-outside-review.md`
  - `.claude/backlog/items/F33-the-report-is-public.md`
- Modify: `.claude/backlog.md` (index region, by backlog-check write mode only)
- Test: `node .claude/tools/backlog-check.mjs --check`

**Interfaces:**
- Consumes: the map above; docs/research-plan.md row text.
- Produces: items F8..F33.

- [ ] **Step 1: Write each item** — frontmatter `id`, `title` (quoted), `kind`, `status` (`planned` or `open`), `parent` (children only), `order`, `spec: docs/research-plan.md`, `depends`/`tests` only where the map has them. Body: `## Evidence` with `- 2026-12-06 — from <key> in [docs/research-plan.md](docs/research-plan.md); imported by F7` (umbrella: `from track <X>`), empty `## Decisions`, `## Scope` with `Done when: <row text>` (step) or `Met when: <row text>` (criterion). Scope prose additions: F22 says tracks C and E are imported there with the spec's prompt; F28 says it also waits on the thesis post C1 in the research repo (not a checked reference until that repo has ids); F32 says the readers come from track E step 15 in the research repo; F11, F18 and F19 note the spec says agent-world runs these measurements as its own steps; F12's title line is written `title: "Measure "status within the first minute""` (the parser strips only the outer quotes); F21 notes M2, M3, M5 and M7 are F2, F3, F4, F5 under/beside F1 and M1, M4 are agent-world:S91, agent-world:S92.
- [ ] **Step 2: Check the queue against depends** — for each new item, compute its queue key from the map and confirm every local `depends:` id has a smaller key or is closed (F3, F4); `agent-world:` ids are exempt. Expected: none downward (F28 at 52 depends on F27 at 51). Any downward one stops the task and goes back to the planner.
- [ ] **Step 3: Regenerate the index** — `node .claude/tools/backlog-check.mjs` (no flag); confirm the diff of `.claude/backlog.md` is only new rows.
- [ ] **Step 4: Check** — run the full check; fix any finding in the new files only.
- [ ] **Step 5: Commit** — `git add .claude/backlog .claude/backlog.md && git commit -m "F7: import tracks A, B and D as F8 to F33"`.

