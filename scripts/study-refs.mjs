#!/usr/bin/env node
// Study references (F34): dry-run, apply or scan the agent-world references in
// <root>/docs/studies. Classification lives in lib/study-refs.mjs (pure); file
// IO and the agent-world lookup live here.
//   node scripts/study-refs.mjs [--root <dir>] [--leave <file>] [--apply | --scan]
// --leave defaults to study-refs-leave.json beside this script (tests pass their own).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tokens, rewrite } from './lib/study-refs.mjs'
import { siblingLookup } from '../.claude/tools/lib/backlog-load.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const opt = (name) => (args.indexOf(name) >= 0 ? args[args.indexOf(name) + 1] : undefined)
const LEAVE = JSON.parse(readFileSync(resolve(opt('--leave') ?? join(HERE, 'study-refs-leave.json')), 'utf8'))

const root = resolve(opt('--root') ?? process.cwd())
const apply = args.includes('--apply')
const scan = args.includes('--scan')
if (apply && scan) {
  console.error('study-refs: --apply and --scan are exclusive')
  process.exitCode = 2
} else main()

function walk(dir) {
  let out = []
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const e of entries) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out = out.concat(walk(p))
    else if (e.isFile()) out.push(p)
  }
  return out
}

function main() {
  const files = walk(join(root, 'docs', 'studies'))
    .map((abs) => ({ abs, rel: relative(root, abs).split(sep).join('/') }))
    .sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0))
  let binary = 0
  const texts = []
  for (const f of files) {
    const buf = readFileSync(f.abs)
    if (buf.includes(0)) {
      binary++
      continue
    }
    texts.push({ ...f, text: buf.toString('utf8') })
  }
  if (scan) return doScan(texts, binary)
  let total = 0
  let written = 0
  for (const f of texts) {
    if (!f.rel.endsWith('.md')) continue
    const r = rewrite(f.text, f.rel, LEAVE)
    if (r.changes.length === 0) continue
    for (const c of r.changes) {
      console.log(`${f.rel}:${c.line}`)
      console.log(`- ${c.old}`)
      console.log(`+ ${c.new}`)
    }
    total += r.changes.length
    if (apply) {
      writeFileSync(f.abs, r.text)
      written++
    }
  }
  console.log(`binary skipped: ${binary}`)
  console.log(`total: ${total} changed lines${apply ? `, ${written} files written` : ' (dry-run, nothing written)'}`)
}

function doScan(texts, binary) {
  let fail = false
  const counts = {}
  const prefixed = new Set()
  const listed = new Set()
  let total = 0
  for (const f of texts) {
    for (const t of tokens(f.text, f.rel, LEAVE)) {
      total++
      counts[t.cls] = (counts[t.cls] ?? 0) + 1
      if (t.cls === 'prefixed') {
        prefixed.add(t.id)
        continue
      }
      if (t.cls === 'listed') listed.add(`${f.rel}\0${t.line}\0${t.id}`)
      if (t.cls === 'reference') fail = true
      console.log(`${f.rel}:${t.line} ${t.id} ${t.cls}`)
    }
  }
  for (const e of LEAVE) {
    if (!listed.has(`${e.file}\0${e.line}\0${e.token}`)) {
      console.log(`dead leave entry: ${e.file}:${e.line} ${e.token}`)
      fail = true
    }
  }
  for (const cls of Object.keys(counts).sort()) console.log(`class ${cls}: ${counts[cls]}`)
  console.log(`total: ${total} tokens`)
  console.log(`binary skipped: ${binary}`)
  const items = siblingLookup(root)('agent-world')
  if (items === null || items === 'self') {
    console.log('unchecked: agent-world is not checked out')
  } else {
    const known = new Set(items.map((it) => it.meta?.id).filter(Boolean))
    const ids = [...prefixed].sort()
    console.log(`checked: ${ids.length} ids against agent-world`)
    for (const id of ids) {
      if (!known.has(id)) {
        console.log(`unknown: agent-world:${id}`)
        fail = true
      }
    }
  }
  if (fail) process.exitCode = 1
}
