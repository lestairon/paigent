# F5 — history stays where it happened (M7): check

Date: 2026-12-06. Checked at main 0727355. F5 asks three things; each is shown below.

1. Closed S items stay in agent-world. `.claude/backlog/items/` holds 34 files, all named F<n>-*; none carries an S id, so no S item was copied here.
2. The studies cite their evidence as `agent-world:` references. `node scripts/study-refs.mjs --scan` exits 0: no token is classed as a bare reference, 6849 tokens, 2363 of them prefixed, and the 74 ids it prefixed were checked against agent-world (none unknown). Tokens left bare by ruling: code 282, not-prose 4117, metric 45, quote 31, path 7, listed 3, link 1. Built by F34 (merge de08be1); evidence file `.superpowers/sdd/2026-12-06-study-references/study-refs-scan.txt`.
3. No S id is reused here. Same listing as clause 1: every item id is F<n>; the research repo uses R<n>.

Not part of this check: pipeline text in `.claude/`, test fixtures and ledgers keep their bare ids (F34 scope); the agent-world debris in CLAUDE.md is Track B (F24).
