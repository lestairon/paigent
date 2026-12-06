<!-- Exported 2026-12-06 from https://claude.ai/artifact/KrA8PhFT38BGyFeJze8jnM (rev 14). The backlog wins on any conflict: this file is a plan, not a status. -->

# Research and Content Backlog — Pipeline, Study, Writing

Dec 5, 2026 · @Lestairon Black

Five tracks of work, written as backlog items so Claude Code can import them and run each one through /step. Status lives only in the backlog after import, not in this doc.

## How this maps to your backlog

Each track becomes an umbrella item. Each row becomes a child item. The columns use your backlog's own vocabulary, so importing is a mechanical translation.

| Column here | Backlog field |
| --- | --- |
| Key (A1, B3, …) | Temporary handle only. Real ids are assigned at import, and the importer reports the key-to-id map |
| Kind | `kind`: **step** (something to build: planned → closed) or **criterion** (something to prove: open → met or failed) |
| Track | `parent` (the track's umbrella item) |
| Row order | `order`, as positions under the parent |
| Done when | Step: the acceptance line of its plan. Criterion: what counts as `## Evidence` |
| Depends on | Dependency, so /step's premise check treats it as blocking |

The doc deliberately has no status column. Status is a checked claim in the backlog, and a second copy here would be the confidently wrong status file your anti-goals warn about.

**Where the items live.** There are three repos, and each keeps its own backlog in its own `.claude/backlog/`. The repo is the memory, so no backlog is ever shared or mirrored between repos.

| Repo | Holds | Backlog tracks | Id prefix |
| --- | --- | --- | --- |
| `agent-pipeline` (new, open source later) | Core tools, the Claude Code adapter, studies, the report | A, B (with M), D | F |
| `research` (new) | Site, posts, video scripts, study notebooks | C, E | R |
| The Rust project (existing) | The product. It uses a pinned framework version and runs the A3, A10 and A11 measurement steps as ordinary steps | Its own items only | S (unchanged) |

Cross-repo dependencies and evidence are written as `repo:id` (for example `agent-pipeline:F12`). Until the checker resolves them (M5), it reports them as unchecked rather than trusting them.

**Getting the doc into Claude Code.** Export this doc to Markdown and commit it (for example as `docs/research-plan.md`), with an entry in `links.md` saying the backlog wins on any conflict. If your Claude Code has a connector that reads Claude docs, you can give it the link instead.

**Import prompt** to paste into Claude Code:

```text
Read docs/research-plan.md. Import the tracks that belong to this repo (see "Where the items live") into the backlog:
1. Create one umbrella step per track for this repo, titled as the track heading, in track order.
2. For each row in those tracks, create an item with kind from the Kind column, title from the Item column, parent = its track, order = row order.
3. Put "Done when" in the body: for a criterion, as the evidence it needs; for a step, as its acceptance line.
4. Record "Depends on" as dependencies once all items exist, translating keys to ids. Write a dependency on another repo's item as repo:key and flag it unchecked.
5. Make every write through backlog-write.mjs in one batch, set only initial statuses (planned / open), then run the checker in --check mode.
6. Reply with the key-to-id map and any check findings. Change no existing items.
```

## Critical path

The baseline (A2, A3) is the longest chain and gates the most work, so start it first. The release, the thesis post and the study steps can run alongside it.

&#91;embedded content: critical path across tracks · main gates only\]

Items with no dependencies (A4, A6 to A9, C0, C2, C3, C5, D1) can go into any free slot.

## Track A: prove the pipeline's thesis

This track turns the critique into evidence. A1 is the headline claim, and most of the other items exist to make it believable. Run one pipeline change per step, as your measurement rule requires.

| Key | Kind | Item | Done when | Depends on |
| --- | --- | --- | --- | --- |
| A1 | criterion | The pipeline beats a plain baseline on cost and quality | A verdict of better, worse or can't tell, with numbers, from A3 | A3 |
| A2 | step | Define the baseline protocol | A spec names the baseline (one plain Claude Code session with subagents), the matched task set, the metrics (tokens, cost, wall-clock, review-clean rate, defects found after merge) and the analysis | — |
| A3 | step | Run the baseline on at least 5 matched tasks | Both arms recorded with the pipeline's own measures. At least 5, because your study found one step can't be read | A2 |
| A4 | step | Measure "status within the first minute" | Time and tokens to the first correct status statement in a fresh session, with and without the digest hook, across several sessions | — |
| A5 | step | Trial on a second, different repo | The pipeline closes several items in the research repo, which is not Rust, with every adaptation logged | M6 |
| A6 | step | Self-grading audit | A sample of fault labels re-labelled blind by a different reviewer model and by you; agreement reported, plus what the 13 of 13 reviewer-model finding means for fault-class statistics | — |
| A7 | step | Move /step control flow into code | A state-machine script drives the stages and /step only calls it. The instruction lines removed are counted, and step outcomes are no worse over the following steps | — |
| A8 | step | Check summary fidelity | Sampled five-line returns compared with their diffs and reviews, plus a planted-fact test across siblings; error rate reported | — |
| A9 | step | Measure time spent waiting on the owner | Wall-clock time blocked on your decisions, per step, from the ledger | — |
| A10 | step | Ablation: no saboteur | Steps run without mutation testing; change in defects found after merge and in cost | A3 |
| A11 | step | Ablation: no forwarded excerpts | Steps run with agents allowed to re-read files; change in cost and fix rounds | A3 |
| A12 | step | Upgrade the brief | A glossary, one worked example following a single task from plan to merge, and absolute cost per step (tokens, dollars, minutes) | A4, A9 |

## Track B: open-source release

Release the framework so that a stranger can run it, with the project it grew out of left behind.

### Migration first (M)

The migration happens before the release. Throughout, the framework is developed using a pinned, installed release of itself, the way a compiler builds its next version with its current one. A change in progress never runs the pipeline that is changing it.

| Key | Kind | Item | Done when | Depends on |
| --- | --- | --- | --- | --- |
| M1 | step | Freeze the Rust repo | No step in progress, no lanes running, `--check` clean, and the commit tagged as the extraction point | — |
| M2 | step | Extract the framework with its history | `git filter-repo` copies the framework paths (tools, hooks, agents, skill, studies) into a private `agent-pipeline` repo, and the core's tests pass there | M1 |
| M3 | step | Install command | An `init` and `sync` command installs a pinned framework version into a repo's `.claude/`, leaving the project's data untouched (backlog, plans, ledgers) | M2 |
| M4 | step | The Rust repo uses the pinned version | The framework copies are replaced by the install. Preflight and `--check` are clean, and one small item runs from plan to merge | M3 |
| M5 | step | Per-repo id prefixes and cross-repo references | The checker accepts `repo:id` in dependencies and evidence. It resolves them when the sibling repo is checked out and reports them as unchecked otherwise | M2 |
| M6 | step | Bootstrap the `research` repo | `init` runs, tracks C and E are imported with the prompt above, and `--check` is clean | M3, M5 |
| M7 | criterion | History stays where it happened | Closed S items stay in the Rust repo. The studies move to `agent-pipeline` with their evidence rewritten as `rust-repo:` references, and no S id is reused | M5 |

### Release (B)

| Key | Kind | Item | Done when | Depends on |
| --- | --- | --- | --- | --- |
| B1 | step | Split the core from the Claude Code adapter | The core (unit schema, backlog checker and writer, validators) and the adapter (hooks, agent definitions, the /step skill) sit in separate folders, and the core's tests pass alone | M4 |
| B2 | step | Remove project-specific parts | No Rust or economy-ledger rules remain in the core. A secrets scan of the history is clean | B1 |
| B3 | step | Toy example repo and a 5-minute quickstart | A small sample project where one item goes from planned to merged using the README alone | B2 |
| B4 | step | Write the README | The thesis, the seven principles, what is specific to Claude Code, the known limits, and a licence. The licence is your decision (MIT or Apache-2.0) | B3 |
| B5 | criterion | A stranger can run the quickstart | One outside person, or a fresh session given only the README, completes B3's quickstart; the friction points are logged | B4 |
| B6 | step | Publish and announce | The repo is public, pinned on your GitHub profile, and linked from the thesis post (C1) | B5, C1 |

## Track C: posts and videos

Each title promises one surprising fact in plain words, and the first paragraph delivers it. Rules for every post and video:

- **Stranger test:** someone who uses any coding agent (Claude Code, Cursor, Copilot) would click it, with no knowledge of your pipeline.
- **No private vocabulary before the payoff.** Rung, lane, saboteur and ledger appear only after they are defined, or not at all.
- **Lead with a number or a reversal of what people expect,** never with the topic. "Cache misses" is a topic; "resuming an agent cost more than restarting it" is a finding.
- **Never claim more than the data shows.** The qualifier goes in the subtitle, not in a footnote.
- **Write the post first.** A short covers its one finding; a long video uses the post as its script.

Items are working titles; the final titles are chosen at publish time.

| Key | Kind | Item (working title) | Done when | Depends on |
| --- | --- | --- | --- | --- |
| C0 | step | Set up the site | A personal site is live, posts are published from Markdown in this repo, and the site is linked from your GitHub profile | — |
| C1 | step | "Stop giving your coding agents memory. Give them files that can fail a check." | Published. Built around the table of each memory problem and its structural answer, written in plain words | C0 |
| C2 | step | "Resuming an AI agent can cost more than starting a fresh one" | Published. Covers the five-minute cache expiry, that returning after a break was the largest single cost, and that re-reading files was only about 10% | C0 |
| C3 | step | "My AI workflow 'improvements' were coin flips" | Published. One run gave a false verdict 26 to 70% of the time, about five runs are needed, and the post shows how to measure properly | C0 |
| C4 | step | "The AI reviewer's model decided what counted as a bug" | Published, with the blind re-labelling results | agent-pipeline:A6 |
| C5 | step | "I told my AI planner '5 to 10 tasks'. Every plan had 5 to 10 tasks." | Published. Plans of the same task count ranged from 265 to 2,471 lines; the post explains the fix | C0 |
| C12 | step | "One ignored review note cost 2.2 million tokens" | Published. Tells the story of the finding that was found but not acted on, and the fixed-form returns that close the gap | C0 |
| C6 | step | "My coding pipeline accidentally copies a theory of the brain" | Published. Introduces predictive coding for developers, then maps the pipeline onto it | C1, E9 |
| C7 | step | "Is my agent pipeline better than plain Claude Code? I measured it." | Published whatever the verdict, including "can't tell" | agent-pipeline:A1 |
| C8 | step | Shorts from C2, C3, C5 and C12 | Four shorts of 30 to 60 seconds, each showing its number in the first two seconds and linking its post | C2, C3, C5, C12 |
| C9 | step | "Watch five AI agents take one feature from idea to merge" | A 10 to 20 minute walkthrough on the toy repo | agent-pipeline:B3, C1 |
| C10 | step | Study post after each project | One post per study project, from the Track E step that completes it | Each its own: E4, E5, E6, E10, E12, E14 |
| C11 | criterion | A steady publishing rhythm | At least two posts a month for three months in a row | C0 |

## Track D: research write-up

Track A becomes a short empirical report. The method for measuring a high-variance agent pipeline is a contribution in its own right.

| Key | Kind | Item | Done when | Depends on |
| --- | --- | --- | --- | --- |
| D1 | step | Pick a venue | A shortlist of workshops on LLM agents or AI for software engineering, with deadlines, plus arXiv as the fallback; the choice is yours | — |
| D2 | step | Draft the report | Covers the thesis, design, baseline (A3), ablations (A10, A11), self-grading audit (A6) and the measurement method, with limits stated | A3, A6, A10, A11 |
| D3 | step | Outside review | At least two readers from the communities in Track E step 15 have commented, and each comment is resolved or answered | D2 |
| D4 | criterion | The report is public | Submitted to the chosen venue or posted to arXiv, and linked from the repo and the site | D3, D1 |

## Track E: the study steps

The 15 steps of the Doc become 15 items in order, each depending on the one before. Each item's "Done when" is that step's "You have it when" check, so it lives in one place only. Steps that complete a project feed a Track C post.

| Key | Kind | Item | Done when | Depends on |
| --- | --- | --- | --- | --- |
| E1 | step | Matrices as transformations | Study plan check, step 1 | — |
| E2 | step | Gradients and the chain rule | Study plan check, step 2 | E1 |
| E3 | step | Probability and Bayes | Study plan check, step 3 | E2 |
| E4 | step | Entropy and coding (project 1) | Study plan check, step 4 | E3 |
| E5 | step | Backpropagation (project 3) | Study plan check, step 5 | E2 |
| E6 | step | Language models as compressors (project 2) | Study plan check, step 6 | E4, E5 |
| E7 | step | Inference with one variable | Study plan check, step 7 | E3, E6 |
| E8 | step | Learning the model | Study plan check, step 8 | E7 |
| E9 | step | Prediction and error units | Study plan check, step 9 | E8 |
| E10 | step | A hierarchy on real images (project 4) | Study plan check, step 10 | E9 |
| E11 | step | The field map | Study plan check, step 11 | E10 |
| E12 | step | Predictive coding vs backprop (project 5) | Study plan check, step 12 | E11 |
| E13 | step | Design an experiment | Study plan check, step 13 | E12 |
| E14 | step | Run it and report (project 6) | Study plan check, step 14 | E13 |
| E15 | step | Join the conversation | Study plan check, step 15 | E14 |

E5 needs only E2, so the maths and backprop can run in parallel lanes if you want.
