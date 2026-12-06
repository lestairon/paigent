// Parsed backlog items plus repo facts → findings. No IO.
// facts.exists(path) → boolean; facts.isFile(path) → boolean (defaults to
// exists); facts.onMain(commit) → true, false, 'missing' when the commit is not
// an object in the repo, or null when main cannot be resolved. With
// facts.requireGit, a null answer is itself a finding (main-unresolved);
// without it the rule is skipped, which is what --summary wants.
// facts.sibling(repo) → the sibling repo's parsed items, null when it is not
// checked out, or 'self' when repo names this repo; absent, every repo:id
// reference is xref-unchecked.

import { refsIn, splitRef } from './backlog-xref.mjs'

const STATUSES = {
  step: ['planned', 'in-progress', 'built', 'closed'],
  criterion: ['open', 'met', 'failed'],
}
const RUN_NOTES = 'bench/results/'

const COMMIT_ID = /^[0-9a-f]{7,40}$/

const parentOf = (it) => (typeof it.meta.parent === 'string' && it.meta.parent !== '' ? it.meta.parent : null)

const isRepoPath = (link) => !/^[a-z][a-z0-9+.-]*:/i.test(link) && !link.startsWith('#')

// 'a/./b/../c.md#part' → 'a/c.md'. A path that climbs above the root keeps its
// leading '..', so it can never look like it sits under bench/results/.
function normalise(link) {
  const out = []
  for (const part of link.split('#')[0].split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..' && out.length > 0 && out[out.length - 1] !== '..') out.pop()
    else out.push(part)
  }
  return out.join('/')
}

export function checkItems(items, facts) {
  const findings = []
  const add = (id, rule, message) => findings.push({ id, rule, message })
  const warn = (id, rule, message) => findings.push({ id, rule, message, level: 'warning' })
  const isFile = facts.isFile ?? facts.exists
  const unchecked = []

  const parsed = []
  for (const it of items) {
    if (it.errors.length > 0) {
      for (const e of it.errors) add(it.meta.id ?? it.file, 'parse', `${it.file}: ${e}`)
      continue
    }
    parsed.push(it)
  }

  const byId = new Map()
  for (const it of parsed) {
    const { id } = it.meta
    if (byId.has(id)) add(id, 'duplicate-id', `${it.file} and ${byId.get(id).file} share id ${id}`)
    else byId.set(id, it)
  }

  for (const it of parsed) {
    const { id, kind, status } = it.meta
    const allowed = STATUSES[kind]
    if (!allowed) {
      add(id, 'bad-status', `unknown kind "${kind}" (step or criterion)`)
      continue
    }
    if (!allowed.includes(status)) {
      add(id, 'bad-status', `status "${status}" is not valid for a ${kind} (${allowed.join(', ')})`)
    }

    const links = it.evidence.flatMap((e) => e.links).filter(isRepoPath).map(normalise)
    for (const p of [it.meta.spec, it.meta.plan, it.meta.split, ...links]) {
      if (p && !facts.exists(p)) add(id, 'missing-path', `${p} does not exist`)
    }

    if (kind === 'step' && status === 'closed') {
      if (!it.meta.commit) {
        add(id, 'closed-without-commit', 'a closed step must name the commit that closed it')
      } else if (!COMMIT_ID.test(it.meta.commit)) {
        add(id, 'bad-commit', `commit "${it.meta.commit}" must be a hex commit id of 7 to 40 characters, not a branch or expression`)
      } else {
        const answer = facts.onMain(it.meta.commit)
        if (answer === 'missing') add(id, 'closed-not-on-main', `commit ${it.meta.commit} is not a commit in this repository`)
        else if (answer === false) add(id, 'closed-not-on-main', `commit ${it.meta.commit} is not on main`)
        else if (answer === null) unchecked.push(id)
      }
    }

    if (kind === 'criterion' && (status === 'met' || status === 'failed')) {
      const hasNote = links.some((p) => p.startsWith(RUN_NOTES) && p.length > RUN_NOTES.length && isFile(p))
      if (!hasNote) add(id, 'judged-without-note', `${status} with no evidence line linking an existing note under ${RUN_NOTES}`)
    }

    for (const k of it.meta.tests ?? []) {
      if (byId.get(k)?.meta.kind !== 'criterion') add(id, 'unknown-criterion', `tests names ${k}, which is not a criterion item`)
    }

    const checkLocal = (d) => {
      if (d === id) add(id, 'self-dependency', `${id} depends on itself`)
      else if (!byId.has(d)) add(id, 'unknown-dependency', `depends names ${d}, which is not an item`)
    }
    // A repo:id reference: 'local' when it names this repo, else checked against the sibling.
    const checkRef = ({ repo, id: rid }) => {
      const sib = facts.sibling ? facts.sibling(repo) : null
      if (sib === 'self') return 'local'
      if (sib === null || sib === undefined) {
        warn(id, 'xref-unchecked', `${repo}:${rid} not checked: ${repo} is not checked out beside this repo`)
      } else if (!sib.some((s) => s.meta?.id === rid)) {
        add(id, 'xref-unknown', `${repo}:${rid} is not an item in ${repo}`)
      }
      return 'done'
    }
    // A repo:id naming this repo: the same finding from depends and evidence.
    const checkSelfRef = ({ repo, id: rid }, inDepends) => {
      if (inDepends && rid === id) add(id, 'self-dependency', `${id} depends on itself`)
      else if (!byId.has(rid)) add(id, 'xref-unknown', `${repo}:${rid} is not an item in ${repo} (this repo)`)
    }
    for (const d of it.meta.depends ?? []) {
      if (!d.includes(':')) {
        checkLocal(d)
        continue
      }
      const ref = splitRef(d)
      if (ref === null) add(id, 'unknown-dependency', `depends names ${d}, which is not an item`)
      else if (checkRef(ref) === 'local') checkSelfRef(ref, true)
    }
    const evidenceRefs = refsIn(it.evidence.map((e) => e.text).join('\n'))
    for (const ref of evidenceRefs) {
      if (checkRef(ref) === 'local') checkSelfRef(ref, false)
    }
  }

  // A step that other steps name as parent is an umbrella: it closes with its
  // last child's merge and is exempt from two-in-progress.
  const children = new Map()
  for (const it of parsed) {
    const pid = parentOf(it)
    if (pid === null) continue
    const { id, kind } = it.meta
    const parent = byId.get(pid)
    if (kind !== 'step') add(id, 'bad-parent', `only a step may name a parent; ${id} is a ${kind}`)
    else if (!parent) add(id, 'bad-parent', `parent ${pid} is not an item`)
    else if (parent.meta.kind !== 'step') add(id, 'bad-parent', `parent ${pid} is a ${parent.meta.kind}, not a step`)
    else children.set(pid, [...(children.get(pid) ?? []), it])
  }

  for (const it of parsed) {
    const { id } = it.meta
    const walked = [id]
    const seen = new Set(walked)
    let pid = parentOf(it)
    while (pid !== null) {
      walked.push(pid)
      if (pid === id) {
        add(id, 'parent-cycle', `parent chain loops: ${walked.join(' → ')}`)
        break
      }
      const next = byId.get(pid)
      if (!next || seen.has(pid)) break
      seen.add(pid)
      pid = parentOf(next)
    }
  }

  for (const [pid, kids] of children) {
    const parent = byId.get(pid)
    const open = kids.filter((k) => k.meta.status !== 'closed')
    if (parent.meta.status === 'closed') {
      if (open.length > 0) {
        add(pid, 'umbrella-closed-early', `${pid} is closed but its children ${open.map((k) => k.meta.id).join(', ')} are not`)
      } else if (parent.meta.commit && !kids.some((k) => k.meta.commit === parent.meta.commit)) {
        const merges = kids.map((k) => `${k.meta.id}=${k.meta.commit ?? 'none'}`).join(', ')
        add(pid, 'umbrella-commit', `${pid}'s commit ${parent.meta.commit} is not the merge of any of its children (${merges})`)
      }
    } else if (open.length === 0) {
      const ids = kids.map((k) => k.meta.id).join(', ')
      add(pid, 'umbrella-open', `every child of ${pid} (${ids}) is closed; close ${pid} with the last child's merge`)
    }
  }

  const umbrellas = new Set(children.keys())
  const active = parsed.filter(
    (it) => it.meta.kind === 'step' && it.meta.status === 'in-progress' && !umbrellas.has(it.meta.id),
  )
  if (active.length > 1 && active.some((it) => !it.meta.parallel)) {
    const ids = active.map((it) => it.meta.id)
    add(ids[0], 'two-in-progress', `${ids.join(' and ')} are both in-progress; give each a "parallel:" reason or finish one`)
  }

  if (facts.requireGit && unchecked.length > 0) {
    add(unchecked[0], 'main-unresolved', `no local main branch, so ${unchecked.join(', ')} could not be checked against it`)
  }

  return findings
}
