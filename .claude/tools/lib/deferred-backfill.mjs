// The one-off back-fill of deferred records from ledgers written before S25:
// which ledger lines become records, what they touch, and where they go.
// Mechanical, nothing judged by meaning; lines it cannot place are reported,
// not guessed (spec §5.12). The record grammar is lib/deferred-records.mjs's.
// No IO, never throws on any string input.
//
// Candidate lines, per ledger:
//   (a) every line starting with a list marker ("- " or "<digits>. ") under a
//       "## " heading that says carried or deferred, unless nothing but "none"
//       (or nothing at all) follows the marker and the source prefix (branch:,
//       branch-fix-<n>:, task-<n>:, fix-<n>:);
//   (b) any other line that is no heading and no "Ruling", says minor, says
//       deferred or carried, and has a ":" at or after "minor".
// A candidate identical to an earlier one after the marker and the source
// prefix is a duplicate. Duplicates, and every other line saying deferred or
// carried, are unselected, each with its reason.
//
// Touched paths: a path in a code span, or a bare file name or path outside
// one, that names exactly one tracked file (or is a directory some tracked
// file is under). §N.M sections count only for an item with a spec:.
//
// Ledger paths are named under the ledger root planBackfill is given
// (default .superpowers/sdd, the configured one from the CLI).
//
// Placing: a ledger belongs to the one readable item whose plan: stem is the
// ledger's directory. Only a closed step other than S9, with no record from a
// close-out, gets records, numbered after its highest id in ledger line order.
// A line already recorded from this ledger is skipped, so a second run adds
// nothing.

const CARRIED_HEADING = /carried|deferred/i
const SAYS_DEFERRED = /\b(?:deferred|carried)\b/i
const SAYS_MINOR = /\bminors?\b/i
const LIST_MARKER = /^(?:- |\d+\. )/
const SOURCE_PREFIX = /^(?:branch|branch-fix-\d+|task-\d+|fix-\d+)\s*:\s*/
const RULE_REASON = 'not a deferred-finding line by the rule'

const CODE_SPAN = /(?<!`)`([^`\n]+)`(?!`)/g
const BARE_FILE = /[A-Za-z0-9_.\/-]+\.(?:rs|mjs|js|ts|md|sh|json|toml|css|html|txt|py|yml|yaml)\b/g
const SECTION = /§\d+(?:\.\d+)*/g

const list = (value) => (Array.isArray(value) ? value : [])
const collapse = (s) => s.replace(/\s+/g, ' ').trim()
// A record's what: the line without its list marker, whitespace collapsed.
const whatOf = (line) => collapse(line.replace(LIST_MARKER, ''))
// What duplicates and "none" are judged on: the same, without the source prefix.
const keyOf = (line) => whatOf(line).replace(SOURCE_PREFIX, '')

const isCarriedItem = (line) => LIST_MARKER.test(line) && whatOf(line) !== '' && keyOf(line).toLowerCase() !== 'none'

function isMinorLine(line) {
  if (/^#{1,6}\s/.test(line) || /^Ruling\b/i.test(line.replace(/^- /, ''))) return false
  const minor = SAYS_MINOR.exec(line)
  return minor !== null && SAYS_DEFERRED.test(line) && line.includes(':', minor.index)
}

// → { selected: [{ line, text }], unselected: [{ line, text, reason }] }
export function candidateLines(text) {
  const selected = []
  const unselected = []
  const first = new Map()
  let carried = false
  String(text ?? '')
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const line = i + 1
      if (/^##? /.test(raw)) carried = raw.startsWith('## ') && CARRIED_HEADING.test(raw)
      if ((carried && isCarriedItem(raw)) || isMinorLine(raw)) {
        const key = keyOf(raw)
        if (first.has(key)) unselected.push({ line, text: raw, reason: `duplicate of line ${first.get(key)}` })
        else {
          first.set(key, line)
          selected.push({ line, text: raw })
        }
      } else if (SAYS_DEFERRED.test(raw)) unselected.push({ line, text: raw, reason: RULE_REASON })
    })
  return { selected, unselected }
}

// The one tracked path a token names, or null.
function resolveToken(token, files) {
  if (token === '') return null
  if (files.includes(token)) return token
  if (token.endsWith('/') && files.some((f) => f.startsWith(token))) return token
  const matches = token.includes('/') ? files.filter((f) => f.endsWith(`/${token}`)) : files.filter((f) => f.slice(f.lastIndexOf('/') + 1) === token)
  return matches.length === 1 ? matches[0] : null
}

// The path-like tokens of a line, in the order it names them.
function pathTokens(text) {
  const spans = [...text.matchAll(CODE_SPAN)].map((m) => ({
    at: m.index,
    token: m[1].replace(/#.*$/, '').replace(/:\d+(?:-\d+)?$/, '').replace(/^\.\//, ''),
  }))
  // Spans are blanked, not removed, so the positions stay comparable.
  const outside = text.replace(CODE_SPAN, (span) => ' '.repeat(span.length))
  const bare = [...outside.matchAll(BARE_FILE)].map((m) => ({ at: m.index, token: m[0] }))
  return [...spans.filter((s) => !/\s/.test(s.token)), ...bare].sort((a, b) => a.at - b.at).map((t) => t.token)
}

// → { paths, sections }, each unique and in first-seen order. A tracked path
// the touches: grammar cannot hold (whitespace, comma, backtick) is dropped.
export function touchesOf(text, { files, spec } = {}) {
  const line = String(text ?? '')
  const tracked = list(files)
  const paths = pathTokens(line)
    .map((token) => resolveToken(token, tracked))
    .filter((p) => p !== null && !/[\s,`]/.test(p))
  const sections = spec ? [...line.matchAll(SECTION)].map((m) => m[0]) : []
  return { paths: [...new Set(paths)], sections: [...new Set(sections)] }
}

const planStem = (plan) => plan.slice(plan.lastIndexOf('/') + 1).replace(/\.md$/, '')

function claimant(items, dir) {
  const claims = items.filter((it) => it?.errors?.length === 0 && typeof it.meta.plan === 'string' && planStem(it.meta.plan) === dir)
  return claims.length === 1 ? claims[0] : null
}

// Why an item's ledger gets no records, or null when it does.
function refusal(item, records) {
  if (!item) return 'no item claims this ledger'
  const { id, status } = item.meta
  if (id === 'S9') return "S9's item is never written"
  if (status !== 'closed') return `${id} is not closed; its close-out writes its records`
  if (records.some((r) => !r.from.backfill)) return `${id} already has close-out records`
  return null
}

function recordLines(id, { line, text }, { path, files, spec, date }) {
  const { paths, sections } = touchesOf(text, { files, spec })
  const touches = [...paths.map((p) => `\`${p}\``), ...sections].join(', ')
  return [
    `- ${id} — ${whatOf(text)}`,
    `  - from: back-fill — \`${path}\`:${line}`,
    `  - touches: ${touches || 'unknown'}`,
    `  - state: ${date} — open`,
  ]
}

// items: loadItems' result; loaded: loadRecords' result; ledgers: [{ dir,
// text }]; files: the tracked paths; date: YYYY-MM-DD. → { writes: [{ file,
// id, lines }], placed: [{ id, ledger, line }], unplaced and unselected:
// [{ ledger, line, text, reason }] }, where a placed id is the new record's
// and ledger is the ledger file's path.
export function planBackfill({ items, loaded, ledgers, files, date, ledger = '.superpowers/sdd' } = {}) {
  const writes = []
  const placed = []
  const unplaced = []
  const unselected = []
  for (const { dir, text } of list(ledgers)) {
    const path = `${ledger}/${dir}/progress.md`
    const candidates = candidateLines(text)
    unselected.push(...candidates.unselected.map((u) => ({ ledger: path, ...u })))
    const item = claimant(list(items), dir)
    const records = (item && list(loaded).find((e) => e.file === item.file)?.records) || []
    const reason = refusal(item, records)
    if (reason !== null) {
      unplaced.push(...candidates.selected.map((s) => ({ ledger: path, ...s, reason })))
      continue
    }
    const { id, spec } = item.meta
    const recorded = new Set(records.filter((r) => r.from.path === path).map((r) => r.from.line))
    let n = Math.max(0, ...records.filter((r) => r.item === id).map((r) => r.n))
    const lines = []
    for (const candidate of candidates.selected.filter((s) => !recorded.has(s.line))) {
      const record = `${id}-D${++n}`
      lines.push(...recordLines(record, candidate, { path, files, spec, date }))
      placed.push({ id: record, ledger: path, line: candidate.line })
    }
    if (lines.length > 0) writes.push({ file: item.file, id, lines })
  }
  return { writes, placed, unplaced, unselected }
}

// The item text with the record lines at the end of its ## Deferred section,
// which is added at the end of the file when there is none.
export function insertRecords(itemText, lines) {
  const text = String(itemText ?? '')
  const all = text.split('\n')
  const heading = all.findIndex((l) => l.startsWith('## ') && l.trimEnd() === '## Deferred')
  if (heading === -1) return `${[text.trimEnd(), '', '## Deferred', ...list(lines)].join('\n')}\n`
  const next = all.findIndex((l, i) => i > heading && l.startsWith('## '))
  let at = next === -1 ? all.length : next
  while (at > heading + 1 && all[at - 1].trim() === '') at--
  all.splice(at, 0, ...list(lines))
  return `${all.join('\n').trimEnd()}\n`
}
