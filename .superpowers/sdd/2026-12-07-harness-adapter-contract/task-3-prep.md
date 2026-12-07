as of ab9d94e
- claude-code fragment, planner — .claude/agents/planner.md:37-44 — begin marker, blank, **Working in scripts.** block, blank, end marker
- claude-code fragment, reviewer — .claude/agents/reviewer.md:35-43 — same layout
- claude-code fragment, implementer — .claude/agents/implementer.md:22-30 — same layout
- claude-code fragment, saboteur — .claude/agents/saboteur.md:20-28 — same layout
- marker lines — .claude/agents/planner.md:37 and :44 (same text in the other three) — exactly `<!-- harness:claude-code begin -->` and `<!-- harness:claude-code end -->`, each with a blank line on both sides
- harness-neutral-text.test.mjs — .claude/tools/tests/harness-neutral-text.test.mjs:1 — 7 tests: one claude-code fragment per agent, shared text and step templates free of HARNESS_SYNTAX, anchors, neutral wording
- reviewer The check — .claude/agents/reviewer.md:47 — now "(pass the line as one quoted argument, so the shell does not split it)"
