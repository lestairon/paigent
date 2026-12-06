# Task 2 review: study-refs CLI

Checked against the plan's Task 2 and its Review Focus. I ran the full check myself; no cargo, so no check record was reused.

- Full check: exit 0 (1911 pass, 0 fail). Log: /tmp/claude-1000/s/325282081836/scratchpad/f34t2-full.log.
- Dry-run over the real tree: exit 0, `total: 1187 changed lines (dry-run, nothing written)`, `binary skipped: 0`. `git status --porcelain docs/studies scripts` is empty afterwards.
- Scan with agent-world present: exit 1, as it should be before Task 3 (reference 2358). Counts: code 282, link 1, listed 3, metric 45, not-prose 4117, path 11, quote 32, reference 2358, total 6849. The classes add up to the total. It printed `checked: 0 ids against agent-world` and no dead leave entry. git status in agent-world is empty.
- The 8 CLI tests cover every level the plan asks for: unchecked gives exit 0, an unknown prefixed id gives exit 1, a dead leave entry gives exit 1, a bare reference gives exit 1 before apply, `--apply` touches only .md files (the .csv is untouched), a second apply changes nothing, the sibling resolves from a worktree, and a binary file is skipped.
- agent-world is found only through `siblingLookup(root)('agent-world')`. Nothing in the code builds a relative path to it.
- `.claude/framework.json` is unchanged in the range and names no `scripts/` path, so install would not copy the scripts.
- The commit holds exactly the three files the task names.

Rulings on the implementer's concerns:
1. `--leave <file>`: when the option is absent the code uses `opt('--leave') ?? join(HERE,'study-refs-leave.json')`, so the committed file is the default. The dead-entry check runs on whatever file is loaded. The real scan, which passes no option, is not weakened. This is an acceptable addition.
2. Three entries are right. The Review Focus says "the `S1/S10` leave entry taking both ids as `listed`", which needs one entry per token on line 575, and line 94 S1 is the session label. The Interfaces line "two entries" counts lines, not tokens, so it is a slip in the plan's wording, not a defect in the work.
3. `pre-S24` → `pre-agent-world:S24` is a reference: the Review Focus names `pre-S24` as a reference. Task 3's strip-and-compare removes `agent-world:(?=S\d)` and so gives back `pre-S24` exactly; the check still holds.

Findings:
- minor: `--leave` (and `--root`) given as the last argument with no value makes `resolve(undefined)` throw a TypeError instead of a usage error. Only a hand mistake can trigger it. — check: soft
- minor: the plan's Interfaces says the leave file holds "two entries", while the rulings and Review Focus need three. This is a slip in the plan; the commit is right. — check: soft

full check: EXIT=0
amend: none
range: 143009e..b08c551
verdict: approved
fault: —
why: full check EXIT=0 (1911 pass); dry-run writes nothing, every scan level is tested, --leave keeps the committed default, three leave entries match the S1/S10 ruling

## Summary
did: scripts/study-refs.mjs walks docs/studies (sorted, NUL-byte files skipped and counted): dry-run prints file:line with -/+ lines and a total, --apply writes only changed .md files, --scan lists non-prefixed tokens with class counts and total, fails on reference or a dead leave key, and checks prefixed ids via siblingLookup (absent -> unchecked, exit 0; missing id -> unknown, exit 1); leave file and 8 CLI tests
found: the leave ruling names three tokens (line 94 S1; line 575 S1 and S10), so the leave file holds three entries, not "two"; real tree dry-run 1187 changed lines, scan classes reference 2358, listed 3, code 282, quote 32, metric 45, path 11, link 1, not-prose 4117 (total 6849), no dead keys; agent-world resolves from the worktree but its items parse to "checked: 0 ids" while nothing is prefixed yet
differs: added a --leave <file> option (default the committed leave file) so fixture trees are not failed by the real tree's leave keys
open: none (minor from Task 1 review: dead variable pre in study-refs.test.mjs:134, outside this task's Files)
safe: no agent-world writes, read-only real-tree runs (git status of docs/studies empty), no pinned values changed, commit b08c551 holds only the three named files
