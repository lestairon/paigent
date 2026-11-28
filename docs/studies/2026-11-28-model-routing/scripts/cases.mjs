#!/usr/bin/env node
// Prints, for each case task (a fix round, or an important+ finding in its first review), its Attempts rows
// from the ledger at the pinned commit. Reading aid for section 2 of the study; writes data/cases.csv
// (no Attempts "why" text, only try, kind and fault). Usage: node cases.mjs [--print]
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const HERE = path.dirname(fileURLToPath(import.meta.url))
const REPO = path.resolve(HERE, '../../../..')
const AT = 'e4f7332'
const { readAttempts } = await import(path.join(REPO, '.claude/tools/lib/ledger-blocks.mjs'))
const csv = (f) => { const [h, ...b] = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => l.split(',')); return b.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))) }
const show = (rel) => { try { return execFileSync('git', ['-C', REPO, 'show', AT + ':' + rel], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) } catch { return '' } }
const D = path.join(HERE, '..', 'data')
const tasks = csv(path.join(D, 'tasks.csv')).filter((t) => t.stratum !== 'older')
const reviews = csv(path.join(D, 'reviews.csv'))
const steps = csv(path.join(REPO, 'docs/studies/2026-11-27-pipeline-measures/data/steps.csv'))
const ledger = Object.fromEntries(steps.map((s) => [s.step, s.ledger]))
Object.assign(ledger, { S35: '2026-11-27-measure-pipeline-changes', S36: '2026-11-27-backlog-writes-without-orchestrator', S48: '2026-11-27-summary-row-retest', S49: '2026-11-27-readable-pane' })
const out = []
for (const t of tasks) {
  const r1 = reviews.find((r) => r.step === t.step && r.task === t.task && r.section === '1')
  const ci = r1 ? +r1.critical + +r1.important : 0
  if (+t.fix_rounds === 0 && ci === 0) continue
  const rows = readAttempts(show('.superpowers/sdd/' + ledger[t.step] + '/progress.md')).rows.filter((r) => r.task === +t.task)
  if (process.argv.includes('--print')) console.log(t.step + ' T' + t.task + ' ' + t.impl_model + '/' + t.review_model + ' fix' + t.fix_rounds + ' ci' + ci + ' :: ' + rows.map((r) => '#' + r.try + ' ' + r.kind + ' ' + (r.fault || '-') + ': ' + r.why.slice(0, 220)).join(' || '))
  out.push({ step: t.step, task: t.task, task_kind: t.task_kind, impl_model: t.impl_model, review_model: t.review_model, fix_rounds: t.fix_rounds, first_critical: r1?.critical ?? '', first_important: r1?.important ?? '',
    brief_chars: t.brief_chars, plan_files: t.plan_files, plan_files_claude: t.plan_files_claude, size_lines: t.size_lines, attempts: rows.length, faults: rows.map((r) => r.fault || '-').join(' ') })
}
const h = Object.keys(out[0])
fs.writeFileSync(path.join(D, 'cases.csv'), [h.join(','), ...out.map((r) => h.map((k) => r[k]).join(','))].join('\n') + '\n')
