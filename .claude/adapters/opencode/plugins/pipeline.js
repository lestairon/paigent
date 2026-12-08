// OpenCode plugin for the pipeline: the read log (C5) and the backlog digest (C4).
//
// Every hook name and ctx field here comes from the study's harness matrix
// (docs/studies/2026-12-07-harness-portability/matrix.md) and is UNVERIFIED
// until the live trial (docs/opencode-trial.md):
//   row 5  SessionStart hook: unknown in the v2 plugin events, so the digest is
//          appended to the first tool result a session sees instead.
//   row 6  hook after a file read: plugin `tool.execute.after` (and `before`,
//          where the arguments are captured by callID).
//   row 9  project directory: none stated; `ctx.location.directory`, with
//          `ctx.directory` and `ctx.worktree` as fallbacks.
// The plugin never throws and never blocks a tool: every hook body is wrapped,
// and a missing lib or digest script leaves the tool result unchanged.
// Export nothing but PipelinePlugin: OpenCode may treat every export as a plugin.

import { spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'

const TOOLS = {
  read: 'Read',
  'codebase-memory-mcp_get_code_snippet': 'mcp__codebase-memory-mcp__get_code_snippet',
}

const DIGEST_RULE = '--- backlog digest ---'

const str = (v) => (typeof v === 'string' ? v : undefined)

// OpenCode args to the Claude Code tool_input that readRow reads.
function toolInput(args) {
  const a = args !== null && typeof args === 'object' ? args : {}
  return {
    file_path: str(a.filePath) ?? str(a.file_path),
    offset: a.offset,
    limit: a.limit,
    qualified_name: str(a.qualified_name),
  }
}

export const PipelinePlugin = async (ctx) => {
  const directory = ctx?.directory ?? ctx?.location?.directory ?? ctx?.worktree
  const pending = new Map()
  const digested = new Set()
  let lib
  let digest

  async function loadLib() {
    if (lib !== undefined) return lib
    try {
      const url = pathToFileURL(directory + '/.claude/tools/lib/read-log.mjs').href
      lib = await import(url)
    } catch {
      lib = null
    }
    return lib
  }

  function digestText() {
    if (digest !== undefined) return digest
    digest = ''
    try {
      const r = spawnSync('bash', [directory + '/.claude/hooks/session-digest.sh'], {
        cwd: directory,
        encoding: 'utf8',
        timeout: 10000,
      })
      if (r.status === 0 && typeof r.stdout === 'string') digest = r.stdout.trimEnd()
    } catch {}
    return digest
  }

  async function logRead(input, output) {
    const tool = TOOLS[input?.tool]
    if (tool === undefined) return
    const args = pending.get(input.callID) ?? input.args
    const l = await loadLib()
    if (l === null || typeof directory !== 'string') return
    const row = l.readRow(
      {
        tool_name: tool,
        tool_input: toolInput(args),
        tool_response: output?.output,
        session_id: str(input.sessionID),
        cwd: directory,
      },
      new Date(),
    )
    if (row === null) return
    const p = l.logPath(directory)
    mkdirSync(dirname(p), { recursive: true })
    appendFileSync(p, JSON.stringify(row) + '\n')
  }

  function addDigest(input, output) {
    const session = str(input?.sessionID)
    if (session === undefined || digested.has(session)) return
    if (typeof directory !== 'string' || typeof output?.output !== 'string') return
    const text = digestText()
    if (text === '') return
    output.output = output.output + '\n' + DIGEST_RULE + '\n' + text
    digested.add(session)
  }

  return {
    'tool.execute.before': async (input, output) => {
      try {
        if (TOOLS[input?.tool] === undefined) return
        pending.set(input.callID, output?.args)
      } catch {}
    },
    'tool.execute.after': async (input, output) => {
      try {
        await logRead(input, output)
      } catch {}
      try {
        addDigest(input, output)
      } catch {}
      try {
        pending.delete(input?.callID)
      } catch {}
    },
  }
}
