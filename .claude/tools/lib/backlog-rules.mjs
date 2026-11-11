// Parsed backlog items plus repo facts → findings. No IO.
// facts.exists(path) → boolean; facts.isFile(path) → boolean (defaults to
// exists); facts.onMain(commit) → true, false, 'missing' when the commit is not
// an object in the repo, or null when main cannot be resolved. With
// facts.requireGit, a null answer is itself a finding (main-unresolved);
// without it the rule is skipped, which is what --summary wants.

const STATUSES = {
  step: ['planned', 'in-progress', 'built', 'closed'],
  criterion: ['open', 'met', 'failed'],
}
const RUN_NOTES = 'bench/results/'

const COMMIT_ID = /^[0-9a-f]{7,40}$/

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
    for (const p of [it.meta.spec, it.meta.plan, ...links]) {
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
  }

  const active = parsed.filter((it) => it.meta.kind === 'step' && it.meta.status === 'in-progress')
  if (active.length > 1 && active.some((it) => !it.meta.parallel)) {
    const ids = active.map((it) => it.meta.id)
    add(ids[0], 'two-in-progress', `${ids.join(' and ')} are both in-progress; give each a "parallel:" reason or finish one`)
  }

  if (facts.requireGit && unchecked.length > 0) {
    add(unchecked[0], 'main-unresolved', `no local main branch, so ${unchecked.join(', ')} could not be checked against it`)
  }

  return findings
}
