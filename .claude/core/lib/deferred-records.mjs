// The records under an item's `## Deferred` section → { records, problems }.
// Grammar: docs/superpowers/plans/2026-11-25-deferred-records.md, Context,
// "Record grammar" (S25). A record is one line `- <item>-D<n> — <what>` and
// field lines indented two spaces: from, touches, optional rule, state, and
// zero or more `left by`. A record with any problem is left out of records.
// No IO, never throws.
//
// Records are parsed beside parseItem, never inside it, on purpose (plan
// Owner decisions, "Records are parsed beside parseItem"): any entry in
// parseItem's errors drops the item from the index, the order chains and the
// digest, so one malformed record must not blank them. backlog-check reports
// these problems as its own findings instead.

const RECORD = /^- ([A-Za-z][A-Za-z0-9]*)-D([1-9]\d*) — (\S.*)$/
const FIELD = /^  - (from|touches|rule|state|left by):(?: (.*))?$/
const FIELD_LIKE = /^\s*- ([^:]+):/
const FENCE = /^(```|~~~)/
const FROM = /^(back-fill — )?`([^`]+)`(?::(\d+))?$/
const SECTION = /^§\d+(?:\.\d+)*$/
const RULE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const STATE = /^(\d{4}-\d{2}-\d{2}) — (?:(open)|taken by ([A-Za-z][A-Za-z0-9]*)|dismissed \((.+)\))$/
const LEFT_BY = /^(\d{4}-\d{2}-\d{2}) — ([A-Za-z][A-Za-z0-9]*) — (\S.*)$/
const ONCE = ['from', 'touches', 'rule', 'state']
const REQUIRED = ['from', 'touches', 'state']

// A repo-relative path: no whitespace, does not start with / or ~, and no
// empty, '.' or '..' segment except one trailing '/'.
function isPath(p) {
  if (p === '' || /\s/.test(p) || /^[/~]/.test(p)) return false
  const segments = (p.endsWith('/') ? p.slice(0, -1) : p).split('/')
  return !segments.some((s) => s === '' || s === '.' || s === '..')
}

function parseFrom(value) {
  const m = FROM.exec(value)
  if (!m || !isPath(m[2])) return null
  return { path: m[2], line: m[3] === undefined ? null : Number(m[3]), backfill: m[1] !== undefined }
}

// → { paths, sections, unknown } or a problem message (a string).
function parseTouches(value, spec, backfill) {
  const tokens = value.trim() === '' ? [] : value.split(/,\s*/).map((t) => t.trim())
  if (tokens.length === 0) return 'touches: names no path or section'
  if (tokens.length === 1 && tokens[0] === 'unknown') {
    return backfill ? { paths: [], sections: [], unknown: true } : 'touches: unknown is allowed only on a back-fill record'
  }
  const paths = []
  const sections = []
  for (const t of tokens) {
    const p = /^`([^`]*)`$/.exec(t)
    if (p && isPath(p[1])) paths.push(p[1])
    else if (SECTION.test(t)) {
      if (typeof spec !== 'string' || spec === '') return `touches: ${t} needs the item's spec:`
      sections.push({ spec, section: t })
    } else if (t === 'unknown') return 'touches: unknown must be the only token'
    else return `touches: "${t}" is not a backticked path or a §N.M section`
  }
  return { paths, sections, unknown: false }
}

export function parseDeferred(text, opts = {}) {
  const records = []
  const problems = []
  try {
    const spec = opts?.spec
    const lines = String(text ?? '').split(/\r?\n/)
    let inside = false
    let current = null

    const problem = (line, message) => {
      problems.push({ line, message })
      if (current) current.bad = true
    }

    const close = () => {
      if (!current) return
      const r = current
      current = null
      if (r.broken) return
      if (!r.malformed) {
        for (const key of REQUIRED) {
          if (!r.fields.has(key)) {
            problems.push({ line: r.line, message: `${r.id}: missing ${key}:` })
            r.bad = true
          }
        }
      }
      if (r.bad) return
      const from = r.from
      const touches = parseTouches(r.fields.get('touches').value, spec, from.backfill)
      if (typeof touches === 'string') {
        problems.push({ line: r.fields.get('touches').line, message: `${r.id}: ${touches}` })
        return
      }
      records.push({
        id: r.id,
        item: r.item,
        n: r.n,
        what: r.what,
        line: r.line,
        from,
        touches,
        rule: r.rule,
        state: r.state,
        leftBy: r.leftBy,
      })
    }

    lines.forEach((raw, i) => {
      const line = i + 1
      if (raw.startsWith('## ')) {
        close()
        inside = raw.trimEnd() === '## Deferred'
        return
      }
      if (!inside || raw.trim() === '') return
      if (FENCE.test(raw)) {
        problem(line, 'a fence line inside ## Deferred (records are never fenced)')
        if (current) current.malformed = true
        return
      }
      const rec = RECORD.exec(raw)
      if (rec) {
        close()
        current = { id: `${rec[1]}-D${rec[2]}`, item: rec[1], n: Number(rec[2]), what: rec[3].trim(), line, fields: new Map(), from: null, rule: null, state: null, leftBy: [], bad: false, malformed: false, broken: false }
        return
      }
      if (raw.startsWith('- ')) {
        close()
        problems.push({ line, message: 'not a record line: "- <item>-D<n> — <what>" (n from 1, an em dash between spaces)' })
        current = { broken: true, bad: true }
        return
      }
      const f = FIELD.exec(raw)
      if (!f) {
        if (current && current.broken) return
        const like = FIELD_LIKE.exec(raw)
        const message = !current
          ? 'a line before any record'
          : like && raw.startsWith('  - ')
            ? `unknown key: ${like[1]}`
            : 'not a field line: fields are "  - <key>: <value>", indented two spaces'
        problem(line, message)
        if (current) current.malformed = true
        return
      }
      if (!current) {
        problem(line, `a ${f[1]}: field before any record`)
        return
      }
      if (current.broken) return
      const key = f[1]
      const value = (f[2] ?? '').trim()
      if (ONCE.includes(key) && current.fields.has(key)) {
        problem(line, `${current.id}: repeated ${key}:`)
        return
      }
      current.fields.set(key, { value, line })
      if (key === 'from') {
        const from = parseFrom(value)
        if (from) current.from = from
        else problem(line, `${current.id}: from: must be [back-fill — ]\`<repo-relative path>\`[:<line>]`)
      } else if (key === 'rule') {
        if (RULE.test(value)) current.rule = value
        else problem(line, `${current.id}: rule: "${value}" is not a rule id`)
      } else if (key === 'state') {
        const s = STATE.exec(value)
        if (s) {
          const kind = s[2] ? 'open' : s[3] ? 'taken' : 'dismissed'
          current.state = { date: s[1], kind, by: s[3] ?? null, reason: s[4] !== undefined && s[4].trim() !== '' ? s[4] : null }
          if (kind === 'dismissed' && current.state.reason === null) problem(line, `${current.id}: state: dismissed needs a reason`)
        } else problem(line, `${current.id}: state: must be "<YYYY-MM-DD> — open", "— taken by <id>" or "— dismissed (<reason>)"`)
      } else if (key === 'left by') {
        const l = LEFT_BY.exec(value)
        if (l) current.leftBy.push({ date: l[1], by: l[2], reason: l[3].trim() })
        else problem(line, `${current.id}: left by: must be "<YYYY-MM-DD> — <step id> — <reason>"`)
      }
    })
    close()
  } catch (e) {
    problems.push({ line: 0, message: `deferred records unreadable: ${e instanceof Error ? e.message : String(e)}` })
  }
  return { records, problems }
}
