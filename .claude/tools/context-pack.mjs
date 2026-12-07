#!/usr/bin/env node
// Context pack for a child step's planner: writes the pack to a file and prints one line.
// Written for plan 2026-11-26-read-ahead (S28, review D7). IO only; the text comes from
// lib/context-pack.mjs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadItems } from '../core/lib/backlog-load.mjs'
import { artifactPaths } from '../core/lib/artifact-paths.mjs'
import { buildContextPack } from './lib/context-pack.mjs'

export const USAGE = [
  'usage: context-pack.mjs --item <id> [--root <path>] [--out <path>]',
  '  --item  the child step whose planner gets the pack (its item has parent:)',
  '  --root  checkout path the backlog, spec, proposal and plans are read from; default the current directory',
  '  --out   where the pack is written; default <root>/<ledger>/context-packs/<id>.md (ledger from .claude/paths.json)',
].join('\n')

const FLAGS = new Set(['--item', '--root', '--out'])

export function parseArgs(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!FLAGS.has(a)) return { error: 'unknown flag ' + a }
    if (i + 1 >= argv.length) return { error: 'missing value for ' + a }
    o[a.slice(2)] = argv[++i]
  }
  if (o.item === undefined) return { error: 'missing --item' }
  return { opts: o }
}

function readText(p) {
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return null
  }
}

const str = (v) => (v === undefined || v === null ? '' : String(v))
const orderOf = (it) => (typeof it.meta.order === 'number' ? it.meta.order : Number.MAX_SAFE_INTEGER)

export function main(argv, env = {}) {
  const p = parseArgs(argv)
  if (p.error) return { code: 2, err: p.error + '\n' + USAGE }
  const id = p.opts.item
  const root = p.opts.root ?? env.cwd ?? '.'
  let ledgerRoot
  try {
    ledgerRoot = artifactPaths(root).ledger
  } catch (e) {
    return { code: 2, err: str(e && e.message) + '\n' + USAGE }
  }
  const items = loadItems(root)
  const item = items.find((it) => it.meta.id === id)
  if (!item) return { code: 2, err: 'unknown item id ' + id + '\n' + USAGE }
  const parentId = str(item.meta.parent)
  if (parentId === '') return { code: 1, out: 'context-pack: none: ' + id + ' has no parent' }
  const parent = items.find((it) => it.meta.id === parentId)
  if (!parent) return { code: 2, err: 'unknown parent item id ' + parentId + '\n' + USAGE }
  const proposalPath = str(parent.meta.split)
  if (proposalPath === '') return { code: 1, out: 'context-pack: none: ' + parentId + ' has no split' }
  const proposalText = readText(resolve(root, proposalPath))
  if (proposalText === null) return { code: 2, err: 'unreadable proposal: ' + proposalPath + '\n' + USAGE }
  const specPath = str(item.meta.spec) || str(parent.meta.spec)
  const specText = specPath === '' ? null : readText(resolve(root, specPath))
  if (specText === null) return { code: 2, err: 'unreadable spec: ' + (specPath || '(no spec:)') + '\n' + USAGE }

  const siblings = items
    .filter((it) => it !== item && str(it.meta.parent) === parentId && it.meta.status === 'closed')
    .sort((a, b) => orderOf(a) - orderOf(b))
    .map((it) => {
      const plan = str(it.meta.plan)
      const ledger = plan === '' ? null : join(root, ledgerRoot, basename(plan).replace(/\.md$/, ''), 'progress.md')
      return {
        id: str(it.meta.id),
        title: str(it.meta.title),
        plan,
        progressText: ledger === null ? null : readText(ledger),
        planText: plan === '' ? null : readText(resolve(root, plan)),
      }
    })

  const r = buildContextPack({
    itemId: id,
    itemText: readText(join(root, item.file)) ?? '',
    parentId,
    parentText: readText(join(root, parent.file)) ?? '',
    proposalPath,
    proposalText,
    specPath,
    specText,
    siblings,
  })
  if (!r.ok) return { code: 1, out: 'context-pack: none: ' + r.reason }

  const out = p.opts.out ?? join(root, ledgerRoot, 'context-packs', id + '.md')
  try {
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, r.text)
  } catch (e) {
    return { code: 2, err: 'cannot write ' + out + ': ' + str(e && e.message) + '\n' + USAGE }
  }
  const head = r.text.split('\n')[1] ?? ''
  const n = (head.match(/§/g) ?? []).length
  return { code: 0, out: 'context-pack: ' + out + ' (' + n + ' sections, ' + siblings.length + ' siblings)' }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = main(process.argv.slice(2), { cwd: process.cwd() })
  if (r.out) process.stdout.write(r.out + '\n')
  if (r.err) process.stderr.write(r.err + '\n')
  process.exitCode = r.code
}
