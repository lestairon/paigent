// The backlog view's CLI: serves the page and the read-only API on 127.0.0.1.
//   node .claude/tools/backlog-view/server.mjs [--port N] [--root <repo>] [--dump] [--pane <id>] [--show-summary]
// --show-summary (with --pane only) prints the unit pane with the summary row shown, whatever
// SUMMARY_ROW says, for the acceptance re-run; the served page is not affected.
// --pane <id> prints that node's unit pane as plain text (paneText) and exits 0; a rules node prints
// rulesText, a rule ruleText and a rule group its heading and each rule's ruleText (exit 0); an
// unknown id, or a node with no unit or rules pane, exits 2 with a message.
// Reads schema.json and, through snapshot.mjs and routes.mjs, the repo's
// backlog, plans and ledgers; writes nothing (no pid files, no logs).
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { join, resolve } from 'node:path'
import { checkSchema } from '../lib/view-schema.mjs'
import { paneText } from '../lib/unit-pane.mjs'
import { ruleText, rulesText } from '../lib/rules-pane.mjs'
import { createHandler, resolveNode, rulesOf, unitOf } from './routes.mjs'
import { createState } from './snapshot.mjs'

const HERE = import.meta.dirname
const SCHEMA = join(HERE, 'schema.json')
const USAGE = 'usage: node .claude/tools/backlog-view/server.mjs [--port N] [--root <repo>] [--dump] [--pane <id>] [--show-summary]'

function usage(why) {
  process.stderr.write(`backlog-view: ${why}\n${USAGE}\n`)
  process.exit(2)
}

function parseArgs(argv) {
  const opts = { port: 8790, root: join(HERE, '..', '..', '..'), dump: false, pane: null, showSummary: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dump') opts.dump = true
    else if (a === '--show-summary') opts.showSummary = true
    else if (a === '--port') {
      const v = argv[++i]
      if (v === undefined || !/^\d+$/.test(v) || Number(v) > 65535) usage(`bad port: ${v ?? '(missing)'}`)
      opts.port = Number(v)
    } else if (a === '--pane') {
      const v = argv[++i]
      if (v === undefined || v === '') usage('--pane needs a node id')
      opts.pane = v
    } else if (a === '--root') {
      const v = argv[++i]
      if (v === undefined || v === '') usage('--root needs a path')
      opts.root = v
    } else usage(`unknown argument: ${a}`)
  }
  if (opts.showSummary && opts.pane === null) usage('--show-summary needs --pane')
  opts.root = resolve(opts.root)
  return opts
}

function loadSchema() {
  let schema
  let errors
  try {
    schema = JSON.parse(readFileSync(SCHEMA, 'utf8'))
    errors = checkSchema(schema)
  } catch (err) {
    errors = [String(err.message ?? err)]
  }
  if (errors.length > 0) {
    process.stderr.write(`backlog-view: invalid schema ${SCHEMA}\n${errors.map((e) => `  ${e}\n`).join('')}`)
    process.exit(2)
  }
  return schema
}

function rulesPaneText({ kind, pane }) {
  if (kind === 'rules') return rulesText(pane)
  if (kind === 'rule') return ruleText(pane)
  const head = `§${pane.section} ${pane.title}${pane.summary ? ' — ' + pane.summary : ''}\n`
  return head + pane.rules.map((r) => '\n' + ruleText(r)).join('')
}

const opts = parseArgs(process.argv.slice(2))
const schema = loadSchema()
const state = createState(opts.root, schema)

if (opts.dump) {
  const { version, tree } = state.current()
  process.stdout.write(JSON.stringify({ version, roots: tree }, null, 2) + '\n')
  process.exit(0)
}

if (opts.pane !== null) {
  const snap = state.current()
  const found = resolveNode(snap, opts.pane)
  if (!found) usage(`unknown node: ${opts.pane}`)
  const rules = rulesOf(snap, found.info)
  if (rules !== null) {
    process.stdout.write(rulesPaneText(rules))
    process.exit(0)
  }
  const unit = unitOf(snap, schema, opts.pane, found.info, undefined, opts.showSummary ? { show: true } : {})
  if (unit === null) usage(`no unit pane for ${opts.pane} (kind ${found.info.kind})`)
  process.stdout.write(paneText(unit.rows))
  process.exit(0)
}

const server = http.createServer(createHandler({ state, schema, staticDir: join(HERE, 'static') }))
server.listen(opts.port, '127.0.0.1', () => {
  process.stdout.write(`backlog-view: http://127.0.0.1:${server.address().port}/\n`)
})
server.on('error', (err) => {
  process.stderr.write(`backlog-view: cannot listen on 127.0.0.1:${opts.port}: ${err.code ?? err.message}\n`)
  process.exit(1)
})
const stop = () => {
  server.close()
  server.closeAllConnections()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
