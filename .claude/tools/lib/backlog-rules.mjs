// Parsed backlog items plus repo facts → findings. No IO.
// facts.exists(path) → boolean; facts.onMain(commit) → boolean, or null when
// git is unavailable (the closed-not-on-main rule is then skipped).

const STATUSES = {
  step: ['planned', 'in-progress', 'built', 'closed'],
  criterion: ['open', 'met', 'failed'],
}
const RUN_NOTES = 'bench/results/'

const isRepoPath = (link) => !/^[a-z][a-z0-9+.-]*:/i.test(link) && !link.startsWith('#')

export function checkItems(items, facts) {
  const findings = []
  const add = (id, rule, message) => findings.push({ id, rule, message })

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

    const links = it.evidence.flatMap((e) => e.links).filter(isRepoPath)
    for (const p of [it.meta.spec, it.meta.plan, ...links]) {
      if (p && !facts.exists(p)) add(id, 'missing-path', `${p} does not exist`)
    }

    if (kind === 'step' && status === 'closed') {
      if (!it.meta.commit) {
        add(id, 'closed-without-commit', 'a closed step must name the commit that closed it')
      } else if (facts.onMain(it.meta.commit) === false) {
        add(id, 'closed-not-on-main', `commit ${it.meta.commit} is not on main`)
      }
    }

    if (kind === 'criterion' && (status === 'met' || status === 'failed')) {
      const hasNote = links.some((p) => p.startsWith(RUN_NOTES) && facts.exists(p))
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

  return findings
}
