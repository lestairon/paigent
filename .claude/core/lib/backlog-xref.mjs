// repo:id references (e.g. agent-world:S90) in dependencies and evidence. No IO.
// A token is a lowercase repo name, a colon, then an uppercase prefix and digits;
// "agent-world: docs/x.md" (space after the colon) and URLs are not tokens.
const TOKEN = /\b([a-z][a-z0-9-]*):([A-Z]+[0-9]+)\b/g
const LINK_TARGET = /(\[[^\]]*\])\([^)\s]+\)/g

// 'agent-world:S90' → { repo: 'agent-world', id: 'S90' }; null when s is not one token.
export function splitRef(s) {
  const m = /^([a-z][a-z0-9-]*):([A-Z]+[0-9]+)$/.exec(String(s))
  return m ? { repo: m[1], id: m[2] } : null
}

// Every reference in text, unique, in order. Markdown link targets are dropped
// first: links stay path checks.
export function refsIn(text) {
  const out = []
  const seen = new Set()
  for (const m of String(text).replace(LINK_TARGET, '$1').matchAll(TOKEN)) {
    const key = `${m[1]}:${m[2]}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ repo: m[1], id: m[2] })
  }
  return out
}
