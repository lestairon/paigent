# Fix wave 1 scoped re-review (0282fff..d60f571)

Spec: compliant. Quality: approved. Critical none; important none.

Checks run:
- Shell: cmd='echo first && false && echo last' -> exitCode 1, file "first\nEXIT=1". cmd='echo a && echo b' -> 0, "a\nb\nEXIT=0".
- The three example strings are identical in the diff (implementer, reviewer, saboteur).
- Full check from WT: node --test exit 0; backlog-check exit 0 ("backlog: 23 items, no contradictions"); preflight exit 0.
- reviewer.md scope sentence now allows scratchpad redirects, with a ledger fallback. Unawaited start is conditional on (dispatched #N). SKILL.md re-review inputs include item 2's inputs.
- Only the 4 listed files changed; no frontmatter lines touched.

Minor: reviewer.md "Big output stays out" bullet has no "no scratchpad" parenthetical (brief asked for it only in implementer/saboteur; the scope sentence covers it).
Minor: the SKILL.md rewrap leaves a short orphan line ("resume. A"); cosmetic.
pinned_values_unplanned: none
