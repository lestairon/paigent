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
  if (shownFile) openFile(shownFile.root, shownFile.path, shownFile.from)
  else if (selectedId !== null) select(selectedId)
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

function renderRow(node, path) {
  const wrap = el('div', 'node')
  const row = el('div', 'row')
  row.dataset.id = node.id
  if (node.kind === 'part' || node.kind === 'outline') row.classList.add('proposed')
  if (node.status === 'dropped') row.classList.add('dropped')
  const kids = node.children || []
  const cycle = path.has(node.id)
  const open = kids.length > 0 && !cycle && expanded.has(node.id)
  const toggle = el('span', 'toggle', kids.length && !cycle ? (open ? OPEN : CLOSED) : '')
  const d = node.display || {}
  const icon = el('span', 'icon', d.icon || '')
  if (d.colour) icon.style.color = d.colour
  row.append(toggle, icon, el('span', 'rid', node.id), el('span', 'title', node.title))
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

async function select(id) {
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
    paneEl.replaceChildren(el('p', 'note', String(e.message || e)))
  }
}

// One section per row of the unit pane (pane.unit.rows): the label as a small
// heading, each line as text. Every string goes through textContent (el()).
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

function renderUnit(unit) {
  const box = el('div', 'unit')
  for (const row of unit.rows || []) {
    const sec = el('section', 'unit-row unit-' + row.row)
    sec.appendChild(el('h4', 'unit-label', row.label))
    for (const l of row.lines || []) sec.appendChild(unitLineEl(l))
    box.appendChild(sec)
  }
  return box
}

function renderPane(pane) {
  paneEl.replaceChildren()
  currentFile = pane.file
  currentRoot = pane.root
  if (pane.unit && Array.isArray(pane.unit.rows)) paneEl.appendChild(renderUnit(pane.unit))
  const table = el('table')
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
  paneEl.appendChild(body)
  const links = el('div', 'links')
  for (const l of pane.links || []) {
    const btn = el('button', null, l.label + ': ' + l.path)
    if (l.servable === false) {
      btn.disabled = true
      links.append(btn, el('span', 'note', 'not servable'))
    } else {
      btn.addEventListener('click', () => openFile(l.root, l.path, ''))
      links.appendChild(btn)
    }
  }
  paneEl.appendChild(links)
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

async function openFile(root, path, from) {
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
  paneEl.replaceChildren(view)
}

poll()
setInterval(poll, POLL_MS)
