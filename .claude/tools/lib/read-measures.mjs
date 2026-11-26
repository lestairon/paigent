// Pure measures over the PostToolUse read log (S27, D14). No IO, never throws; bad lines are skipped.
// Input rows come from lib/read-log.mjs readRow; only numbers and agent types reach the output.

const SNIPPET = 'mcp__codebase-memory-mcp__get_code_snippet'
const CHARS_PER_TOKEN = 3.6

const tok = (chars) => Math.round(chars / CHARS_PER_TOKEN)

function bound(x) {
  return typeof x === 'number' && Number.isFinite(x) ? x : null
}

function isToolCode(path) {
  return typeof path === 'string' && (path.includes('/.claude/tools/') || path.startsWith('.claude/tools/'))
}

function rows(text) {
  const out = []
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue
    try {
      const o = JSON.parse(line)
      if (o !== null && typeof o === 'object' && !Array.isArray(o)) out.push(o)
    } catch {
      // skipped
    }
  }
  return out
}

// { reads, tokens, byType, toolCode, snippets, partial } over rows with ts in [from, to] and, when
// sessions is an array, a session in it; null when no row qualifies.
export function readMeasures(text, { from, to, sessions } = {}) {
  try {
    if (typeof text !== 'string' || text === '') return null
    const lo = bound(from)
    const hi = bound(to)
    const keep = Array.isArray(sessions) ? new Set(sessions) : null
    const chars = { all: 0, toolCode: 0, snippets: 0 }
    const byChars = {}
    const out = { reads: 0, tokens: 0, byType: {}, toolCode: { reads: 0, tokens: 0 }, snippets: { reads: 0, tokens: 0 }, partial: 0 }
    for (const r of rows(text)) {
      const ts = typeof r.ts === 'string' ? Date.parse(r.ts) : NaN
      if (Number.isNaN(ts)) continue
      if ((lo !== null && ts < lo) || (hi !== null && ts > hi)) continue
      if (keep && !keep.has(r.session)) continue
      const n = typeof r.chars === 'number' && Number.isFinite(r.chars) && r.chars > 0 ? r.chars : 0
      const type = typeof r.agent_type === 'string' && r.agent_type !== '' ? r.agent_type : 'main'
      out.reads++
      chars.all += n
      if (!out.byType[type]) {
        out.byType[type] = { reads: 0, tokens: 0 }
        byChars[type] = 0
      }
      out.byType[type].reads++
      byChars[type] += n
      if (r.tool === 'Read' && isToolCode(r.path)) {
        out.toolCode.reads++
        chars.toolCode += n
      }
      if (r.tool === SNIPPET) {
        out.snippets.reads++
        chars.snippets += n
      }
      if (r.partial === true) out.partial++
    }
    if (out.reads === 0) return null
    out.tokens = tok(chars.all)
    out.toolCode.tokens = tok(chars.toolCode)
    out.snippets.tokens = tok(chars.snippets)
    for (const t of Object.keys(out.byType)) out.byType[t].tokens = tok(byChars[t])
    return out
  } catch {
    return null
  }
}
