'use strict'

const POLL_MS = 3000
const STORE_KEY = 'backlog-view.expanded'
const OPEN = String.fromCharCode(0x25be)
const CLOSED = String.fromCharCode(0x25b8)
const DOT = String.fromCharCode(0xb7)

let version = null
let treeData = null
let selectedId = null
let currentFile = null
let currentRoot = null
let shownFile = null
let requestSeq = 0
let expanded = loadExpanded()
let expandedSeeded = expanded !== null
if (expanded === null) expanded = new Set()

const treeEl = document.getElementById('tree')
const paneEl = document.getElementById('pane')
const statusEl = document.getElementById('status')

function loadExpanded() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    return raw === null ? null : new Set(JSON.parse(raw))
  } catch (e) {
    return null
  }
}

function saveExpanded() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...expanded]))
  } catch (e) {
    // storage unavailable: expansion simply is not persisted
  }
}

// The one place HTML is inserted: html is the server's renderMarkdown /
// renderFile output (lib/view-markdown.mjs), which escapes all source text
// and emits a fixed tag set. Never pass anything else here.
function setRendered(el, html) {
  el.innerHTML = html
}

function el(tag, cls, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined && text !== null) e.textContent = text
  return e
}

function badgeEl(b) {
  return el('span', 'badge ' + b.type, b.text)
}

async function poll() {
  try {
    const res = await fetch('/api/tree' + (version === null ? '' : '?since=' + encodeURIComponent(version)))
    if (!res.ok) throw new Error('http ' + res.status)
    const data = await res.json()
    if (!data.unchanged) {
      version = data.version
      treeData = data.roots
      renderTree()
      refreshPane()
    }
    statusEl.textContent = 'version ' + version + ' - last poll ' + new Date().toLocaleTimeString()
  } catch (e) {
    statusEl.textContent = 'server unreachable'
  }
}

function refreshPane() {
  if (current) showView(current, { push: false })
  else if (shownFile) openFile(shownFile.root, shownFile.path, shownFile.from, { push: false })
  else if (selectedId !== null) select(selectedId, { push: false })
  else showNow({ push: false })
}

function seedExpansion(node) {
  if (node.kind === 'criterion' || node.kind === 'group') expanded.add(node.id)
  for (const c of node.children || []) seedExpansion(c)
}

function renderTree() {
  if (!treeData) return
  const top = treeData
  if (!expandedSeeded) {
    for (const n of top) seedExpansion(n)
    expandedSeeded = true
    saveExpanded()
  }
  treeEl.replaceChildren()
  for (const n of top) treeEl.appendChild(renderRow(n, new Set()))
  markSelected()
}

// An umbrella is a step with child steps; its row says so, with the count (S52).
function roleTag(node) {
  if (node.kind !== 'step') return null
  const n = (node.children || []).filter((c) => c.kind === 'step').length
  return n >= 1 ? 'umbrella \xb7 ' + n : null
}

function renderRow(node, path) {
  const wrap = el('div', 'node')
  const row = el('div', 'row')
  row.dataset.id = node.id
  if (node.kind === 'part' || node.kind === 'outline') row.classList.add('proposed')
  if (node.status === 'dropped') row.classList.add('dropped')
  if (node.status === 'retired') row.classList.add('retired')
  const kids = node.children || []
  const cycle = path.has(node.id)
  const open = kids.length > 0 && !cycle && expanded.has(node.id)
  const toggle = el('span', 'toggle', kids.length && !cycle ? (open ? OPEN : CLOSED) : '')
  const d = node.display || {}
  const icon = el('span', 'icon', d.icon || '')
  if (d.colour) icon.style.color = d.colour
  row.append(toggle, icon, el('span', 'rid', node.id), el('span', 'title', node.title))
  const tag = roleTag(node)
  if (tag !== null) row.appendChild(el('span', 'role', tag))
  for (const b of node.badges || []) row.appendChild(badgeEl(b))
  if (node.cost) {
    row.appendChild(el('span', 'cost',
      Number(node.cost.tokens).toLocaleString('en-US') + ' tok ' + DOT + ' ' +
      Number(node.cost.seconds).toLocaleString('en-US') + ' s'))
  }
  else if (node.kind === 'task') {
    row.appendChild(el('span', 'cost', 'cost unknown'))
  }
  wrap.appendChild(row)
  if (open) {
    const box = el('div', 'children')
    const next = new Set(path).add(node.id)
    for (const c of kids) box.appendChild(renderRow(c, next))
    wrap.appendChild(box)
  }
  row.addEventListener('click', (ev) => {
    if (kids.length && !cycle && ev.target === toggle) {
      if (expanded.has(node.id)) expanded.delete(node.id)
      else expanded.add(node.id)
      saveExpanded()
      renderTree()
      return
    }
    select(node.id)
  })
  return wrap
}

function markSelected() {
  for (const r of treeEl.querySelectorAll('.row')) {
    r.classList.toggle('selected', r.dataset.id === selectedId)
  }
}

// Navigation (S20-D7): a view is { type: 'node', id } or { type: 'file', root, path, from, via },
// via the node whose pane the file was opened from. Each select or openFile the user starts
// pushes its view (unless it is the one shown) through history.pushState onto the URL hash, so
// the browser's back and forward work; popstate, polling and the load from a hash show a view
// without pushing. The bar at the top of the pane is the path to the shown view: the nodes from
// the top of the tree down to it (or to the node a file was opened from), then the file.
const BACK = String.fromCharCode(0x2190) + ' back'
const SEP = String.fromCharCode(0x203a)
let current = null
let lastAt = 0 // the position of the last entry this page wrote or came back to

function viewHash(v) {
  if (v.type === 'now') return '#now'
  if (v.type === 'node') return '#node=' + encodeURIComponent(v.id)
  return '#file=' + encodeURIComponent(v.root) + ':' + encodeURIComponent(v.path)
}

function parseHash(hash) {
  const s = String(hash || '')
  if (s === '#now') return { type: 'now' }
  try {
    if (s.startsWith('#node=')) {
      const id = decodeURIComponent(s.slice('#node='.length))
      return id ? { type: 'node', id } : null
    }
    if (s.startsWith('#file=')) {
      const rest = s.slice('#file='.length)
      const at = rest.indexOf(':')
      if (at <= 0) return null
      const path = decodeURIComponent(rest.slice(at + 1))
      return path ? { type: 'file', root: decodeURIComponent(rest.slice(0, at)), path, from: '', via: null } : null
    }
  } catch (e) {
    return null
  }
  return null
}

// The position of the shown entry among this page's history entries (0: nothing before it).
// An entry with no state (a hand-edited hash) has the last known position.
function navAt() {
  const s = history.state
  return s && typeof s.at === 'number' ? s.at : lastAt
}

function pushView(v) {
  if (current && viewHash(current) === viewHash(v)) return
  lastAt = current ? navAt() + 1 : 0
  if (current) history.pushState({ view: v, at: lastAt }, '', viewHash(v))
  else history.replaceState({ view: v, at: 0 }, '', viewHash(v))
  current = v
}

// A file opened through a relative link: the server's resolved path replaces the requested
// one in the shown view and the hash, so the hash reopens it with no from.
function settleFile(root, asked, resolved) {
  if (!current || current.type !== 'file' || current.root !== root || current.path !== asked) return
  if (typeof resolved !== 'string' || resolved === asked) return
  const v = { type: 'file', root, path: resolved, from: '', via: current.via }
  current = v
  history.replaceState({ view: v, at: navAt() }, '', viewHash(v))
}

function showView(v, opts) {
  if (v.type === 'now') showNow(opts)
  else if (v.type === 'node') select(v.id, opts)
  else openFile(v.root, v.path, v.from || '', Object.assign({}, opts, { via: v.via }))
}

function viewLabel(v) {
  return v.type === 'node' ? v.id : v.path.split('/').pop()
}

// The ids from a top-level node down to the one named, in the tree as last polled (empty when
// it is not there or the tree has not loaded). A node listed under itself is skipped.
function pathTo(id) {
  const walk = (nodes, trail) => {
    for (const n of nodes || []) {
      if (trail.includes(n.id)) continue
      const next = trail.concat(n.id)
      if (n.id === id) return next
      const found = walk(n.children, next)
      if (found) return found
    }
    return null
  }
  return walk(treeData, []) || []
}

// A task's id repeats its step's (S44/T3 under S44): below its parent a node shows the rest.
function crumbLabel(id, parentId) {
  return parentId && id.startsWith(parentId + '/') ? id.slice(parentId.length + 1) : id
}

function crumbsOf(v) {
  if (v.type === 'now') return [{ id: null, label: 'now', title: 'what is happening now' }]
  const nodeId = v.type === 'node' ? v.id : v.via
  const ids = nodeId ? pathTo(nodeId) : []
  if (nodeId && ids.length === 0) ids.push(nodeId)
  const crumbs = ids.map((id, i) => ({ id, label: crumbLabel(id, ids[i - 1]), title: id }))
  if (v.type === 'file') crumbs.push({ id: null, label: viewLabel(v), title: v.root + ':' + v.path })
  return crumbs
}

function navBarEl() {
  const bar = el('div', 'nav')
  const back = el('button', 'nav-back', BACK)
  back.disabled = !(current && navAt() > 0)
  back.addEventListener('click', () => history.back())
  bar.appendChild(back)
  const now = el('button', 'nav-now', 'now')
  now.addEventListener('click', () => showNow())
  bar.appendChild(now)
  const crumbs = current ? crumbsOf(current) : []
  crumbs.forEach((c, i) => {
    const last = i === crumbs.length - 1
    if (i > 0) bar.appendChild(el('span', 'nav-sep', SEP))
    const btn = el('button', 'nav-view' + (last ? ' current' : ''), c.label)
    btn.title = c.title
    if (!last) btn.addEventListener('click', () => select(c.id))
    bar.appendChild(btn)
  })
  return bar
}

// A hand-edited hash that names a view: its entry has no state yet. It takes the next position
// (the same one when the browser replaced the shown view's own entry). Returns the view to show.
function adoptView(v) {
  if (!current) lastAt = 0
  else if (location.hash !== viewHash(current)) lastAt += 1
  const shown = current && viewHash(current) === viewHash(v) ? current : v
  history.replaceState({ view: shown, at: lastAt }, '', viewHash(shown))
  return shown
}

function onPopState(ev) {
  const s = ev.state
  let v = s && s.view ? s.view : parseHash(location.hash)
  if (!v) return
  if (s && s.view) lastAt = s.at
  else v = adoptView(v)
  current = v
  showView(v, { push: false })
}

window.addEventListener('popstate', onPopState)

// On load: the history entry's view (a reload keeps it), else the view the hash names.
function openFromLocation() {
  const s = history.state
  const v = s && s.view ? s.view : parseHash(location.hash)
  if (!v) return showNow({ push: false })
  if (!(s && s.view)) history.replaceState({ view: v, at: 0 }, '', viewHash(v))
  lastAt = navAt()
  current = v
  showView(v, { push: false })
}

async function select(id, opts = {}) {
  if (opts.push !== false) pushView({ type: 'node', id })
  if (id !== selectedId) shownFile = null
  selectedId = id
  const seq = ++requestSeq
  markSelected()
  try {
    const res = await fetch('/api/node?id=' + encodeURIComponent(id))
    const data = await res.json()
    if (seq !== requestSeq) return
    if (!res.ok) throw new Error(data.error || 'http ' + res.status)
    shownFile = null
    renderPane(data)
  } catch (e) {
    if (seq !== requestSeq) return
    paneEl.replaceChildren(navBarEl(), el('p', 'note', String(e.message || e)))
  }
}

// Plain titles (S49 §6.2, §6.3): a title's trailing id groups such as "(S31-D20)" peeled off
// to a muted tag; a Goal sentence cut at its first clause (the Goal-cut ruling); and the
// formats Now's spend uses. Every string still goes in through textContent (el()).
const ID_TOKEN = /^(?:[SK]\d+(?:\/T\d+|\/P\d+(?:\/\d+)?|-D\d+)?|T\d+|R\d+|P\d+)$/
const LEAD_MARKS = [': ', '; ', ' \u2014 ', ', ']
const LEAD_FROM = 20
const LEAD_MAX = 160

// The ids of a parenthesised group's inside, or null when any token is not an id.
function idsIn(inner) {
  const tokens = String(inner).split(/[\s,]+/).filter((t) => t !== '')
  return tokens.length > 0 && tokens.every((t) => ID_TOKEN.test(t)) ? tokens : null
}

function splitIds(title) {
  const whole = typeof title === 'string' ? title : String(title ?? '')
  let rest = whole
  const ids = []
  for (;;) {
    const m = /\s*\(([^()]*)\)\s*$/.exec(rest)
    if (!m) break
    const found = idsIn(m[1])
    if (found === null) break
    ids.unshift(...found)
    rest = rest.slice(0, m.index)
  }
  const lead = rest.trim()
  return lead === '' ? { lead: whole, ids: [] } : { lead, ids }
}

function leadOf(sentence) {
  const s = typeof sentence === 'string' ? sentence : String(sentence ?? '')
  const ids = []
  let stripped = ''
  let at = 0
  for (const m of s.matchAll(/\(([^()]*)\)/g)) {
    const found = idsIn(m[1])
    if (found === null) continue
    ids.push(...found)
    let before = s.slice(at, m.index)
    let after = m.index + m[0].length
    if (before.endsWith(' ')) before = before.slice(0, -1)
    else if (s[after] === ' ') after += 1
    stripped += before
    at = after
  }
  stripped += s.slice(at)
  let lead = stripped
  let cut = -1
  for (const mark of LEAD_MARKS) {
    const i = stripped.indexOf(mark, LEAD_FROM)
    if (i >= 0 && (cut < 0 || i < cut)) cut = i
  }
  if (cut >= 0) lead = stripped.slice(0, cut)
  if (lead.length > LEAD_MAX) {
    const sp = lead.lastIndexOf(' ', LEAD_MAX)
    lead = lead.slice(0, sp > 0 ? sp : LEAD_MAX) + '\u2026'
  }
  return { lead, ids, cut: lead !== stripped }
}

function fmtTokens(n) {
  return n.toLocaleString('en-US') + ' tokens'
}

function fmtSeconds(s) {
  if (s < 60) return Math.round(s) + ' s'
  if (s < 3600) return Math.round(s / 60) + ' min'
  const m = Math.round(s / 60)
  return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'
}

function idTagsEl(ids) {
  const box = el('span', 'unit-ids')
  for (const id of ids || []) box.appendChild(el('span', 'unit-id', id))
  return box
}
// end of the plain titles

// One section per row of the unit pane (pane.unit.rows) that has lines: the label as
// a small heading, each line as text. Every string goes through textContent (el()).
function unitLineEl(l) {
  const files = Array.isArray(l.files) ? l.files : []
  const cls = 'unit-line' + (l.muted ? ' muted' : '')
  if (files.length > 0) {
    const details = el('details', cls)
    details.appendChild(el('summary', null, l.text))
    const ul = el('ul', 'unit-files')
    for (const f of files) ul.appendChild(el('li', null, f))
    details.appendChild(ul)
    return details
  }
  if (l.link && typeof l.link.path === 'string') {
    const btn = el('button', cls, l.text)
    btn.addEventListener('click', () => openFile(l.link.root, l.link.path, ''))
    return btn
  }
  return el('div', cls, l.text)
}

// Changed (S20-D5): the totals line as text; every further line collapsed under one details
// whose summary counts them, files for a step or commits for a task. A commit line keeps
// its own nested details of files (unitLineEl).
function changedEls(lines, kind) {
  const out = [unitLineEl(lines[0])]
  const rest = lines.slice(1)
  if (rest.length === 0) return out
  const details = el('details', 'unit-more')
  details.appendChild(el('summary', null, rest.length + (kind === 'task' ? ' commits' : ' files')))
  for (const l of rest) details.appendChild(unitLineEl(l))
  out.push(details)
  return out
}

// History (S20-D6): a plain list; the date (and time) muted, then the text, a text longer
// than HISTORY_CUT cut at its last space before it with the whole line in title; a line
// with a link ends in a small open button. paneText keeps every line whole.
const HISTORY_CUT = 140
const HISTORY_DATE = /^(undated|\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?) /
function cutText(t) {
  if (t.length <= HISTORY_CUT) return t
  const at = t.lastIndexOf(' ', HISTORY_CUT)
  return t.slice(0, at > 0 ? at : HISTORY_CUT) + '…'
}

function historyListEl(lines) {
  const ul = el('ul', 'unit-history')
  for (const l of lines) {
    const full = String(l.text ?? '')
    const m = HISTORY_DATE.exec(full)
    const text = m ? full.slice(m[0].length) : full
    const shown = cutText(text)
    const li = el('li', l.muted ? 'muted' : null)
    if (shown !== text) li.title = full
    if (m) li.appendChild(el('span', 'unit-date muted', m[1]))
    li.appendChild(el('span', 'unit-text', shown))
    if (l.link && typeof l.link.path === 'string') {
      const btn = el('button', 'unit-open', 'open')
      btn.addEventListener('click', () => openFile(l.link.root, l.link.path, ''))
      li.appendChild(btn)
    }
    ul.appendChild(li)
  }
  return ul
}

// The task pane (S49 §6.4, R3, R5): the page draws a task's rows as name, summary, ladder, safe,
// changed, then History, Deferred and Links behind closed folds. The rows and paneText keep their
// order; this is the page's grouping only. Every string still goes in through textContent (el()).
function taskOf(id) {
  const m = /\/T(\d+)$/.exec(String(id ?? ''))
  return m ? Number(m[1]) : null
}

// The title's lead with its id tags; the why line only when it carries a sentence; the rest as today.
function nameEls(lines) {
  const out = []
  lines.forEach((l, i) => {
    if (i === 0) {
      const { lead, ids } = splitIds(l.text)
      const d = el('div', 'unit-line unit-lead', lead)
      if (ids.length > 0) d.appendChild(idTagsEl(ids))
      out.push(d)
    } else if (Object.hasOwn(l, 'sentence')) {
      out.push(el('div', 'unit-line unit-prose', 'why: ' + l.sentence))
    } else if (!(i === 1 && String(l.text ?? '').startsWith('why: '))) {
      out.push(unitLineEl(l))
    }
  })
  return out
}

function ladderEls(lines) {
  return lines.map((l) => {
    if (!Object.hasOwn(l, 'rung')) return unitLineEl(l)
    const count = l.count ? ' · ' + l.count.n + ' of ' + l.count.of : ''
    return el('div', 'unit-line unit-rung' + (l.reached ? ' reached' : ''), (l.reached ? '▶ ' : '') + l.plain + count)
  })
}

function safeEls(lines) {
  const out = []
  for (const l of lines) {
    if (Array.isArray(l.facts)) for (const f of l.facts) out.push(el('div', 'unit-line unit-fact', f.plain))
    else out.push(unitLineEl(l))
  }
  return out
}

function foldEl(row, lines) {
  const label = { history: 'History', deferred: 'Deferred records', links: 'Links' }
  const details = el('details', 'unit-row unit-fold unit-' + row)
  details.appendChild(el('summary', null, label[row] + ' (' + lines.length + ')'))
  if (row === 'history') details.appendChild(historyListEl(lines))
  else for (const l of lines) details.appendChild(unitLineEl(l))
  return details
}

// The step pane (S49 §6.3, R3, R4, R5): the Goal's lead, what it did (the step's task nodes in
// the tree the page holds, no new read), its state as badge pills, then Changed and the closed
// History, Deferred and Links folds. A missing value is a "not recorded" pill, never one that reads fine.
function stepTasksOf(id) {
  const seen = new Set()
  const walk = (nodes) => {
    for (const n of nodes || []) {
      if (!n || seen.has(n.id)) continue
      if (n.id === id) return n
      seen.add(n.id)
      const found = walk(n.children)
      if (found) return found
    }
    return null
  }
  const node = walk(treeData)
  return node ? (node.children || []).filter((c) => c && c.kind === 'task') : []
}

function didEl(id) {
  const sec = el('section', 'unit-row unit-did')
  sec.appendChild(el('h4', 'unit-label', 'what it did'))
  const tasks = stepTasksOf(id)
  if (tasks.length === 0) {
    sec.appendChild(el('div', 'unit-line muted', 'no tasks in the plan'))
    return sec
  }
  // The ruling "What it did": done (ledger or step closed), superseded, or no complete line.
  const word = (t) => {
    if (t.status === 'done') return t.statusFrom === 'superseded' ? 'superseded' : 'done'
    if (t.status === 'unknown') return 'not recorded as complete'
    return typeof t.status === 'string' ? t.status : 'not recorded'
  }
  const ul = el('ul')
  for (const t of tasks) {
    const li = el('li')
    const d = t.display || {}
    const icon = el('span', 'icon', d.icon || '')
    if (d.colour) icon.style.color = d.colour
    const { lead, ids } = splitIds(t.title)
    const btn = el('button', 'now-task', lead)
    if (ids.length > 0) btn.appendChild(idTagsEl(ids))
    btn.addEventListener('click', () => select(t.id))
    li.append(icon, btn, el('span', 'muted', word(t)))
    ul.appendChild(li)
  }
  sec.appendChild(ul)
  return sec
}

function pillEl(plain, tone) {
  return el('span', 'badge tone-' + tone, plain)
}

function stateEl(ladder, safe, summary) {
  const sec = el('section', 'unit-row unit-state')
  sec.appendChild(el('h4', 'unit-label', 'state'))
  const rungTone = (r) => (r === 'merged' ? 'ok' : r === 'built' || r === 'branch review clean' ? 'built' : 'none')
  const factTone = (f) => {
    const v = f.value
    if (f.key === 'hard') return v === 'pass' ? 'ok' : v === 'fail' ? 'bad' : 'none'
    if (f.key === 'findings') {
      if (!v || typeof v !== 'object') return 'none'
      return v.critical > 0 ? 'bad' : v.important > 0 ? 'warn' : 'ok'
    }
    if (f.key === 'world') return v === 0 ? 'ok' : v === null || v === undefined ? 'none' : 'warn'
    if (f.key === 'pinned') return v === 'none' ? 'ok' : v === 'not recorded' ? 'none' : 'warn'
    return 'none'
  }
  const stage = ladder.find((l) => l.own === true) || ladder.find((l) => Object.hasOwn(l, 'rung') && l.reached === true)
  if (stage) sec.appendChild(pillEl(typeof stage.plain === 'string' ? stage.plain : String(stage.rung), rungTone(stage.rung)))
  else sec.appendChild(pillEl('stage: not recorded', 'none'))
  for (const l of safe) {
    if (Array.isArray(l.facts)) for (const f of l.facts) sec.appendChild(pillEl(f.plain, factTone(f)))
    else sec.appendChild(unitLineEl(l))
  }
  for (const l of ladder) if (!Object.hasOwn(l, 'rung') && !Object.hasOwn(l, 'own')) sec.appendChild(unitLineEl(l))
  for (const l of summary) sec.appendChild(unitLineEl(l))
  return sec
}

// The title's lead with its id tags; the Goal cut at its first clause with its id tags, the whole
// sentence behind "more" only when something was cut; the rest (the alias) as today.
function goalEls(lines) {
  const out = []
  lines.forEach((l, i) => {
    if (i === 0) {
      const { lead, ids } = splitIds(l.text)
      const d = el('div', 'unit-line unit-lead', lead)
      if (ids.length > 0) d.appendChild(idTagsEl(ids))
      out.push(d)
    } else if (Object.hasOwn(l, 'sentence')) {
      const { lead, ids, cut } = leadOf(l.sentence)
      const d = el('div', 'unit-line unit-prose', lead)
      if (ids.length > 0) d.appendChild(idTagsEl(ids))
      out.push(d)
      if (cut) {
        const more = el('details', 'unit-more')
        more.append(el('summary', null, 'more'), el('div', 'unit-line unit-prose', l.sentence))
        out.push(more)
      }
    } else if (!(i === 1 && String(l.text ?? '').startsWith('why: '))) {
      out.push(unitLineEl(l))
    }
  })
  return out
}

function renderUnit(unit, kind, id) {
  const box = el('div', 'unit')
  const task = kind === 'task'
  const TASK_PAGE = ['name', 'summary', 'ladder', 'safe', 'changed', 'history', 'deferred', 'links']
  const rank = (r) => (TASK_PAGE.includes(r.row) ? TASK_PAGE.indexOf(r.row) : TASK_PAGE.length)
  const rows = task ? [...(unit.rows || [])].sort((a, b) => rank(a) - rank(b)) : unit.rows || []
  const n = task ? taskOf(id) : null
  const step = kind === 'step'
  const linesOf = (name) => {
    const r = (unit.rows || []).find((x) => x && x.row === name)
    return r && Array.isArray(r.lines) ? r.lines : []
  }
  let stateShown = !step
  const showState = () => {
    box.append(didEl(id), stateEl(linesOf('ladder'), linesOf('safe'), linesOf('summary')))
    stateShown = true
  }
  for (const row of rows) {
    if (step && ['summary', 'ladder', 'safe'].includes(row.row)) continue
    if (!stateShown && row.row !== 'name') showState()
    let lines = row.lines || []
    if (n !== null && row.row === 'history') lines = lines.filter((l) => !Object.hasOwn(l, 'unit') || l.unit === 'T' + n)
    if (lines.length === 0) continue
    const fold = (task || step) && ['history', 'deferred', 'links'].includes(row.row)
    const sec = fold ? foldEl(row.row, lines) : el('section', 'unit-row unit-' + row.row)
    if (!fold) sec.appendChild(el('h4', 'unit-label', row.label))
    if (fold) {
      // foldEl drew the lines under its summary.
    } else if (task && row.row === 'name') for (const e of nameEls(lines)) sec.appendChild(e)
    else if (step && row.row === 'name') for (const e of goalEls(lines)) sec.appendChild(e)
    else if (task && row.row === 'ladder') for (const e of ladderEls(lines)) sec.appendChild(e)
    else if (task && row.row === 'safe') for (const e of safeEls(lines)) sec.appendChild(e)
    else if (row.row === 'changed') for (const e of changedEls(lines, kind)) sec.appendChild(e)
    else if (row.row === 'history') sec.appendChild(historyListEl(lines))
    else for (const l of lines) sec.appendChild(unitLineEl(l))
    box.appendChild(sec)
  }
  if (!stateShown) showState()
  return box
}

// The rules pane (spec §7.3, plan S30 Task 8): pane.rules is { kind, pane } from /api/node.
// Every string goes through textContent (el()); no HTML is inserted here.
const RULES_TABS = ['Rules', 'Flow', 'Trace']
let rulesTabShown = 'Rules'
let rulesTabNode = null

function renderRules(rules) {
  const box = el('div', 'unit rules')
  const p = rules.pane || {}
  if (rules.kind === 'rule') box.appendChild(rulePaneEl(p))
  else if (rules.kind === 'group') box.appendChild(groupPaneEl(p))
  else if (rules.kind === 'rules') {
    const tabs = el('div', 'rules-tabs')
    for (const name of RULES_TABS) {
      const btn = el('button', 'rules-tab' + (name === rulesTabShown ? ' active' : ''), name)
      btn.addEventListener('click', () => {
        rulesTabShown = name
        box.replaceWith(renderRules(rules))
      })
      tabs.appendChild(btn)
    }
    box.appendChild(tabs)
    const t = p.tabs || {}
    if (rulesTabShown === 'Flow') box.appendChild(flowTabEl(t.flow || {}))
    else if (rulesTabShown === 'Trace') box.appendChild(traceTabEl(t.trace || {}))
    else box.appendChild(rulesTabEl(t.rules || {}))
    for (const f of p.unread || []) box.appendChild(el('div', 'unit-line note', 'not read: ' + f))
  }
  return box
}

function ruleRowEl(r) {
  const row = el('div', 'row' + (r.retired ? ' retired' : ''))
  row.append(el('span', 'rid', r.id), el('span', 'title', r.name || ''))
  if (r.provenance) row.appendChild(el('span', 'badge estimate', r.provenance))
  if (r.retired) row.appendChild(el('span', 'muted', 'retired ' + r.retired.date + ': ' + r.retired.reason))
  return row
}

function rulesTabEl(tab) {
  const sec = el('div')
  const groups = tab.groups || []
  if (groups.length === 0) sec.appendChild(el('div', 'unit-line muted', 'none'))
  for (const g of groups) {
    const details = el('details', 'unit-row')
    details.appendChild(el('summary', null, '§' + g.section + ' ' + (g.title || '') + (g.summary ? ' — ' + g.summary : '')))
    for (const r of g.rules || []) details.appendChild(ruleRowEl(r))
    sec.appendChild(details)
  }
  return sec
}

function pinsEl(ids) {
  const line = el('div', 'unit-line')
  if (!ids || ids.length === 0) line.appendChild(el('span', 'muted', 'none'))
  for (const id of ids || []) line.appendChild(el('span', 'flow-pin', id))
  return line
}

function flowTabEl(flow) {
  const sec = el('div')
  if (Array.isArray(flow.stages)) {
    for (const b of flow.stages) {
      const boxEl = el('section', 'flow-box')
      boxEl.append(el('h4', 'unit-label', b.stage), pinsEl(b.pins))
      sec.appendChild(boxEl)
    }
  } else {
    sec.appendChild(el('div', 'unit-line muted', 'no Stages line'))
  }
  const always = el('section', 'flow-band')
  always.append(el('h4', 'unit-label', 'always holds'), pinsEl(flow.always))
  const unstaged = el('section', 'flow-band')
  unstaged.append(el('h4', 'unit-label', 'not on the Stages line'), pinsEl(flow.unstaged))
  sec.append(always, unstaged)
  return sec
}

function traceTabEl(trace) {
  const sec = el('div')
  if (trace.planned !== true) sec.appendChild(el('div', 'unit-line muted', 'no plan yet: rules only'))
  else if (trace.traced !== true) sec.appendChild(el('div', 'unit-line muted', 'the plan has no Rule trace'))
  else {
    const columns = trace.columns || []
    const table = el('table')
    const head = el('tr')
    head.appendChild(el('th', null, 'task'))
    for (const c of columns) head.appendChild(el('th', null, '§' + c))
    table.appendChild(head)
    for (const row of trace.rows || []) {
      const tr = el('tr')
      tr.appendChild(el('th', null, 'Task ' + row.task))
      for (const c of columns) tr.appendChild(el('td', null, ((row.cells || {})[c] || []).join(', ')))
      table.appendChild(tr)
    }
    sec.appendChild(table)
  }
  for (const r of trace.rules || []) {
    const text = r.id + (r.marked ? ' (untraced)' : '') + (r.retired ? ' (retired)' : '') +
      ': ' + r.tasks + ' tasks, ' + r.findings + ' findings'
    sec.appendChild(el('div', 'unit-line' + (r.marked ? ' untraced' : '') + (r.retired ? ' muted' : ''), text))
  }
  return sec
}

function ruleSection(label) {
  const sec = el('section', 'unit-row')
  sec.appendChild(el('h4', 'unit-label', label))
  return sec
}

function rulePaneEl(p) {
  const box = el('div')
  box.appendChild(ruleRowEl(p))
  for (const c of p.clauses || []) {
    const sec = ruleSection(c.kind)
    const line = el('div', 'unit-line', c.text)
    for (const s of c.sources || []) {
      if (s.link && typeof s.link.path === 'string') {
        const btn = el('button', 'rule-source', s.text)
        btn.addEventListener('click', () => openFile(currentRoot, s.link.path, ''))
        line.appendChild(btn)
      } else {
        line.appendChild(el('span', 'rule-source', s.text))
      }
    }
    sec.appendChild(line)
    box.appendChild(sec)
  }
  const says = ruleSection('Says')
  if (p.says) says.appendChild(el('blockquote', 'rule-says', p.says))
  else says.appendChild(el('div', 'unit-line muted', 'not recorded'))
  box.appendChild(says)
  const stage = ruleSection('Stage')
  stage.appendChild(el('div', 'unit-line' + (p.stage ? '' : ' muted'), p.stage || 'not recorded'))
  box.appendChild(stage)
  const tasks = ruleSection('Tasks')
  const taskList = p.tasks || []
  tasks.appendChild(el('div', 'unit-line' + (taskList.length ? '' : ' muted'),
    taskList.length ? taskList.map((n) => 'Task ' + n).join(', ') : 'none'))
  box.appendChild(tasks)
  const readings = ruleSection('Readings')
  if ((p.readings || []).length === 0) readings.appendChild(el('div', 'unit-line muted', 'none'))
  for (const r of p.readings || []) readings.appendChild(el('div', 'unit-line', r.kind + ': ' + r.text))
  box.appendChild(readings)
  const findings = ruleSection('Findings')
  if ((p.findings || []).length === 0) findings.appendChild(el('div', 'unit-line muted', 'none'))
  for (const f of p.findings || []) {
    findings.appendChild(el('div', 'unit-line', (f.severity || 'not recorded') + ' ' + f.text +
      ' — check: ' + (f.check || 'not recorded') + ' — ' + f.file))
  }
  for (const f of p.unread || []) findings.appendChild(el('div', 'unit-line note', 'not read: ' + f))
  box.appendChild(findings)
  return box
}

function groupPaneEl(g) {
  const box = el('div')
  const head = ruleSection('§' + g.section + ' ' + (g.title || ''))
  head.appendChild(el('div', 'unit-line' + (g.summary ? '' : ' muted'), g.summary || 'no summary line'))
  box.appendChild(head)
  for (const r of g.rules || []) {
    const one = el('div', 'unit-row')
    one.appendChild(rulePaneEl(r))
    box.appendChild(one)
  }
  return box
}
// end of the rules pane code

function renderPane(pane) {
  paneEl.replaceChildren(navBarEl())
  currentFile = pane.file
  currentRoot = pane.root
  if (pane.unit && Array.isArray(pane.unit.rows)) paneEl.appendChild(renderUnit(pane.unit, pane.kind, pane.id))
  if (pane.rules) {
    if (pane.id !== rulesTabNode) {
      rulesTabNode = pane.id
      rulesTabShown = 'Rules'
    }
    paneEl.appendChild(renderRules(pane.rules))
  }
  // The header pairs as a compact key/value list (style.css .pairs).
  const table = el('table')
  table.className = 'pairs'
  for (const pair of pane.header || []) {
    const tr = el('tr')
    tr.append(el('th', null, pair[0]), el('td', null, pair[1]))
    table.appendChild(tr)
  }
  paneEl.appendChild(table)
  if ((pane.errors || []).length) {
    const ul = el('ul', 'errors')
    for (const e of pane.errors) ul.appendChild(el('li', null, e))
    paneEl.appendChild(ul)
  }
  for (const b of pane.badges || []) paneEl.appendChild(badgeEl(b))
  const body = el('div', 'body')
  setRendered(body, pane.bodyHtml || '')
  wireLinks(body)
  if (pane.kind === 'task') {
    // The plan's text for a task sits behind a closed fold (S49 R3); the same body element.
    const plan = el('details', 'unit-row unit-fold unit-plan')
    plan.append(el('summary', null, "The plan's text for this task"), body)
    paneEl.appendChild(plan)
  } else if (pane.kind === 'step') {
    // The item's own text (Scope, Evidence, Decisions) sits behind a closed fold (S49 §6.3); the same body element.
    const item = el('details', 'unit-row unit-fold unit-item')
    item.append(el('summary', null, "The item's text"), body)
    paneEl.appendChild(item)
  } else paneEl.appendChild(body)
  // One link per line: the label, then the path (a button that opens it).
  const links = el('ul', 'links')
  for (const l of pane.links || []) {
    const li = el('li')
    li.appendChild(el('span', 'link-label', l.label))
    const btn = el('button', 'link-path', l.path)
    if (l.servable === false) {
      btn.disabled = true
      li.append(btn, el('span', 'note', 'not servable'))
    } else {
      btn.addEventListener('click', () => openFile(l.root, l.path, ''))
      li.appendChild(btn)
    }
    links.appendChild(li)
  }
  if ((pane.links || []).length > 0) paneEl.appendChild(links)
}

function wireLinks(container) {
  for (const a of container.querySelectorAll('a')) {
    if (a.dataset.path) {
      a.addEventListener('click', (ev) => {
        ev.preventDefault()
        openFile(currentRoot, a.dataset.path, currentFile || '')
      })
    } else if (a.getAttribute('href') === '#') {
      a.addEventListener('click', (ev) => ev.preventDefault())
    }
  }
}

// Now (S49 §6.1, R3, R4): the default right pane, one block per step in flight from
// /api/now (nowOf). A field with no readable source says "not recorded"; waiting, which other
// gates leave no line for, says "none recorded". A step name opens its pane, a task its own.
const NOT_REC = 'not recorded'

function nowValueEl(text) {
  const v = el('span', 'now-value')
  if (text === null || text === undefined) {
    v.className = 'now-value muted'
    v.textContent = NOT_REC
  } else v.textContent = text
  return v
}

function nowFieldEl(label, value) {
  const f = el('div', 'now-field')
  f.append(el('span', 'unit-label', label), value)
  return f
}

function nowTaskEl(b) {
  const t = b.task
  if (!t || typeof t !== 'object') return nowValueEl(null)
  if (t.allDone === true) return nowValueEl('All ' + t.of + ' tasks complete')
  const v = el('span', 'now-value')
  const split = splitIds(typeof t.title === 'string' ? t.title : NOT_REC)
  const btn = el('button', 'now-task', 'Task ' + t.k + ' of ' + t.of + ': ' + split.lead)
  btn.appendChild(idTagsEl(['T' + t.n, ...split.ids]))
  btn.addEventListener('click', () => select(b.id + '/T' + t.n))
  v.appendChild(btn)
  return v
}

function nowSpentEl(sp) {
  if (!sp || typeof sp !== 'object') return nowValueEl(null)
  const parts = []
  if (typeof sp.tokens === 'number') parts.push(fmtTokens(sp.tokens))
  if (typeof sp.seconds === 'number') parts.push(fmtSeconds(sp.seconds))
  const v = el('span', 'now-value')
  v.appendChild(parts.length > 0 ? el('span', null, parts.join(' \xb7 ')) : el('span', 'muted', NOT_REC))
  const u = sp.unreadable
  if (Number.isInteger(u) && u > 0) {
    v.appendChild(el('span', 'muted', ', ' + u + (u === 1 ? ' cost row' : ' cost rows') + ' unreadable'))
  }
  return v
}

function nowProgressEl(progress) {
  const bar = el('div', 'now-progress')
  for (const p of progress) {
    const seg = el('span', 'now-seg ' + p.state)
    seg.title = 'T' + p.n + ' ' + p.state
    bar.appendChild(seg)
  }
  const v = el('span', 'now-value')
  v.appendChild(bar)
  return v
}

function nowStepEl(b) {
  const sec = el('section', 'unit-row now-step')
  const name = el('button', 'now-name')
  name.append(el('span', 'rid', b.id), el('span', null, b.title))
  name.addEventListener('click', () => select(b.id))
  sec.append(name, el('span', 'badge flight', 'in flight'))
  sec.appendChild(nowFieldEl('Task', nowTaskEl(b)))
  sec.appendChild(nowFieldEl('State', nowValueEl(b.state && typeof b.state.plain === 'string' ? b.state.plain : null)))
  if (Array.isArray(b.progress)) sec.appendChild(nowFieldEl('Progress', nowProgressEl(b.progress)))
  const w = b.waiting && typeof b.waiting.text === 'string' ? nowValueEl(b.waiting.text) : el('span', 'now-value muted', 'none recorded')
  sec.appendChild(nowFieldEl('Waiting on you', w))
  sec.appendChild(nowFieldEl('Spent so far', nowSpentEl(b.spent)))
  const last = b.last && typeof b.last.date === 'string' ? b.last.date + (typeof b.last.time === 'string' ? ' ' + b.last.time : '') : null
  sec.appendChild(nowFieldEl('Last change', nowValueEl(last)))
  return sec
}

function nowEl(data) {
  const box = el('div', 'unit now')
  const steps = data && Array.isArray(data.steps) ? data.steps : []
  if (steps.length === 0) box.appendChild(el('div', 'unit-line muted', 'no step in flight'))
  for (const b of steps) box.appendChild(nowStepEl(b))
  return box
}

async function showNow(opts = {}) {
  if (opts.push !== false) pushView({ type: 'now' })
  selectedId = null
  shownFile = null
  markSelected()
  const seq = (requestSeq += 1)
  try {
    const res = await fetch('/api/now')
    const data = await res.json()
    if (seq !== requestSeq) return
    if (!res.ok) throw new Error(data.error || 'http ' + res.status)
    paneEl.replaceChildren(navBarEl(), nowEl(data))
  } catch (e) {
    if (seq !== requestSeq) return
    paneEl.replaceChildren(navBarEl(), el('p', 'note', 'server unreachable'))
  }
}
// end of the Now code

async function openFile(root, path, from, opts = {}) {
  const via = opts.via !== undefined ? opts.via : (current && current.type === 'file' ? current.via : selectedId)
  if (opts.push !== false) pushView({ type: 'file', root, path, from, via })
  const seq = ++requestSeq
  const view = el('div', 'file')
  view.appendChild(el('h3', null, path))
  try {
    const res = await fetch('/api/file?root=' + encodeURIComponent(root) + '&path=' + encodeURIComponent(path) +
      '&from=' + encodeURIComponent(from))
    const data = await res.json()
    if (seq !== requestSeq) return
    if (!res.ok) {
      view.appendChild(el('p', 'note', data.error || 'error ' + res.status))
    } else {
      currentFile = path
      currentRoot = root
      shownFile = { root, path, from }
      settleFile(root, path, data.path)
      const body = el('div', 'body')
      setRendered(body, data.html || '')
      wireLinks(body)
      view.appendChild(body)
    }
  } catch (e) {
    if (seq !== requestSeq) return
    view.appendChild(el('p', 'note', 'server unreachable'))
  }
  if (seq !== requestSeq) return
  paneEl.replaceChildren(navBarEl(), view)
}

openFromLocation()
poll()
setInterval(poll, POLL_MS)
