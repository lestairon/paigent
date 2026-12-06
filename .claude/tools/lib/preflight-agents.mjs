// Which agent files preflight checks: the framework's shipped agents only, so a
// project's own agents in .claude/agents cannot fail the configuration gate.
// Source, first that applies: the install lock's `files`; else the manifest's
// include/exclude (prefixes relative to .claude/, an entry ending "/" is a
// prefix, else exact); else every agent file. Pure: callers read the files.

const AGENT = /^\.claude\/agents\/[^/]+\.md$/

const matches = (entries, p) => (entries ?? []).some((e) => {
  const full = '.claude/' + e
  return full.endsWith('/') ? p.startsWith(full) : p === full
})

// lock, manifest: parsed objects or null; agentFiles: present .claude/agents/<f>.md paths.
// Returns { check, missing }, repo-relative paths.
export function shippedAgents({ lock, manifest, agentFiles }) {
  const present = new Set(agentFiles)
  if (lock && Array.isArray(lock.files)) {
    const named = lock.files.filter((p) => typeof p === 'string' && AGENT.test(p))
    return { check: agentFiles.filter((p) => named.includes(p)), missing: named.filter((p) => !present.has(p)) }
  }
  if (manifest && Array.isArray(manifest.include)) {
    const shipped = (p) => matches(manifest.include, p) && !matches(manifest.exclude, p)
    const named = manifest.include
      .filter((e) => typeof e === 'string' && !e.endsWith('/'))
      .map((e) => '.claude/' + e)
      .filter((p) => AGENT.test(p) && shipped(p))
    return { check: agentFiles.filter(shipped), missing: named.filter((p) => !present.has(p)) }
  }
  return { check: [...agentFiles], missing: [] }
}
