as of ea07387
- ROLES — .claude/tools/lib/opencode-adapter.mjs:15 — ['planner', 'implementer', 'reviewer', 'saboteur']
- TIERS — .claude/tools/lib/opencode-adapter.mjs:16 — ['opus', 'sonnet']
- DEFAULT_MODELS — .claude/tools/lib/opencode-adapter.mjs:17 — { opus: 'anthropic/claude-opus-4-5', sonnet: 'anthropic/claude-sonnet-4-5' }
- SOURCES — .claude/tools/lib/opencode-adapter.mjs:18 — agent(r) '.claude/agents/<r>.md', fragment(r) '.claude/adapters/opencode/fragments/<r>.md', command '.claude/adapters/opencode/commands/step.md', plugin '.claude/adapters/opencode/plugins/pipeline.js'
- agentFrontmatter — .claude/tools/lib/opencode-adapter.mjs:53 — (role, tier, { paths, models, description }) returns the '---' block joined by '\n', no trailing newline; models merged over DEFAULT_MODELS; throws on unknown role or tier
- openCodeFiles — .claude/tools/lib/opencode-adapter.mjs:85 — ({ read, paths, models }) returns { files: { [path]: string }, errors: string[] }; read(p) returns text or null; paths needs plans and ledger
- output paths — .claude/tools/lib/opencode-adapter.mjs:25 — '.opencode/agents/<role>-<tier>.md' (8), '.opencode/commands/step.md', '.opencode/plugins/pipeline.js'; command and plugin are the source text unchanged
- errors — .claude/tools/lib/opencode-adapter.mjs:93 — '<source path>: missing' per missing agent, fragment, command or plugin source; '<agent path>: <splitPrompt errors>' or '<agent path>: expected one claude-code fragment, found N'
