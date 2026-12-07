as of f7caf63
- harness-fragment.mjs — .claude/tools/lib/harness-fragment.mjs:1 — ESM module, named exports only, no default, no IO
- fragmentMarkers — .claude/tools/lib/harness-fragment.mjs:9 — (harness) -> { begin: '<!-- harness:<h> begin -->', end: '<!-- harness:<h> end -->' }
- splitPrompt — .claude/tools/lib/harness-fragment.mjs:19 — (text) -> { lines: [{n,text,where}], fragments: [{harness,from,to,text}], errors: [string] }; marker matched on trimEnd'd whole line; trailing newline adds no line
- sharedLines — .claude/tools/lib/harness-fragment.mjs:60 — (text) -> [{n,text}] of where === 'shared'
- HARNESS_SYNTAX — .claude/tools/lib/harness-fragment.mjs:64 — 11 {name, re}: tools-call, shell-tag, template-value, Poll, REPL, preview, allSettled, dispatched, nothrow, timeout, mcp-name
- harnessSyntaxHits — .claude/tools/lib/harness-fragment.mjs:78 — ([{n,text}]) -> [{n,name,text}], line order then pattern order, one per pattern per line
