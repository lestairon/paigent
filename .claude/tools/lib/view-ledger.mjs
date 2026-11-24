import { posix } from 'node:path'

const { basename } = posix

// Pure readers for a step's ledger. No IO.
// Completion: a line matching /^(?:[-*]\s+)?Task (\d+): complete\b/ marks that task done.
//   Nothing else counts (DONE_WITH_CONCERNS, "Task 1+2", "Task 6a").
// Cost: table rows after a "| step | agent | model | tokens | duration |" header, up to the next
//   line starting with "#". Prose lines between rows and the separator row are skipped. A step cell
//   exactly T<n> attributes the row to task n; other step cells are ignored. Tokens are a
//   comma-grouped integer, seconds read as "<n> s" at the start of the duration cell. Rows sum per
//   task; one unreadable row makes that task's entry null (unknown).

const DONE = /^(?:[-*]\s+)?Task (\d+): complete\b/
const HEADER = /^\|\s*step\s*\|\s*agent\s*\|\s*model\s*\|\s*tokens\s*\|\s*duration\s*\|\s*$/i
const SECONDS = /^(\d+(?:\.\d+)?)\s*s\b/

export function readLedger(text) {
  const done = new Set()
  const cost = new Map()
  let inTable = false
  for (const line of String(text).split(/\r?\n/)) {
    const m = DONE.exec(line)
    if (m) done.add(Number(m[1]))
    if (HEADER.test(line)) {
      inTable = true
      continue
    }
    if (line.startsWith('#')) {
      inTable = false
      continue
    }
    if (!inTable || !line.startsWith('|')) continue
    const cells = line.split('|').slice(1, -1).map((c) => c.trim())
    const t = /^T(\d+)$/.exec(cells[0])
    if (!t) continue
    const n = Number(t[1])
    if (cost.get(n) === null) continue
    if (cells.length < 5) {
      cost.set(n, null)
      continue
    }
    const tokenText = cells[3].replace(/,/g, '')
    const s = SECONDS.exec(cells[4])
    if (!/^\d+$/.test(tokenText) || !s) {
      cost.set(n, null)
      continue
    }
    const prev = cost.get(n) ?? { tokens: 0, seconds: 0 }
    cost.set(n, { tokens: prev.tokens + Number(tokenText), seconds: prev.seconds + Number(s[1]) })
  }
  return { done, cost }
}

export function ledgerCandidates(planPath, dirs) {
  const base = basename(String(planPath))
  const stem = base.replace(/\.md$/, '')
  const candidates = []
  if (dirs.some((d) => d.name === stem)) candidates.push(stem)
  const others = dirs
    .filter((d) => d.name !== stem && d.planPath !== null && basename(d.planPath) === base)
    .map((d) => d.name)
    .sort()
  candidates.push(...others)
  const progress = candidates.find((c) => dirs.find((d) => d.name === c)?.hasProgress) ?? null
  return { candidates, progress }
}
