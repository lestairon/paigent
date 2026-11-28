// Per step window (from out.json): orchestrator-measures' own split of context growth (returns,
// printed script results, own text, owner text, advisor results). Numbers only.
import { readFileSync, readdirSync } from 'node:fs'
import { parseSession, orchestratorMeasures } from '../../../../.claude/tools/lib/orchestrator-measures.mjs'
const T = '/home/lestairon/.claude/projects/-home-lestairon-projects-agent-world/'
const out = JSON.parse(readFileSync(new URL('./out.json', import.meta.url)))
const cache = {}
const res = {}
for (const [id, r] of Object.entries(out)) {
  const f = require_(r.session)
  const s = cache[f] ??= parseSession(readFileSync(T + f, 'utf8'))
  const m = orchestratorMeasures([{ session: s, window: { from: Date.parse(r.start), to: Date.parse(r.end) } }])
  res[id] = { turns: m.turns, waitOnly: m.waitOnly, returns: m.returns, returnTokens: m.returnTokens, printedTokens: m.printedTokens, ownTokens: m.ownTokens, ownerTokens: m.ownerTokens, advisorResult: m.advisor.resultTokens, ctx0: m.contextStart, ctx1: m.contextClose, growth: m.growth, unattributed: m.unattributed }
}
function require_(prefix) { return readdirSync(T).find((n) => n.startsWith(prefix) && n.endsWith('.jsonl')) }
console.log(JSON.stringify(res))
