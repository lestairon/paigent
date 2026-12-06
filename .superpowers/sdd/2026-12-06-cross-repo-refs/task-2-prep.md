as of b49ab62
- depends — .claude/tools/lib/backlog-rules.mjs:93 — for (const d of it.meta.depends ?? []) {
- depends — .claude/tools/lib/backlog-rules.mjs:95 — if (d === id) add(id, 'self-dependency', `${id} depends on itself`)
- depends — .claude/tools/lib/backlog-rules.mjs:96 — else if (!byId.has(d)) add(id, 'unknown-dependency', `depends names ${d}, which is not an item`)
- depends — .claude/tools/lib/backlog-parse.mjs:47 — } else if (key === 'depends') {
- depends — .claude/tools/lib/backlog-parse.mjs:48 — if (!Array.isArray(value)) errors.push('depends must be an inline list, e.g. [F2, agent-world:S90]')
