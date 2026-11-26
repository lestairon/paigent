// Pure helpers for the PostToolUse read log (S27, D14). No IO, never throws.
// A row holds numbers, paths, tool names and agent types only, never content.

const READ = 'Read'
const SNIPPET = 'mcp__codebase-memory-mcp__get_code_snippet'

const str = (v) => (typeof v === 'string' ? v : null)

function responseChars(response) {
  if (typeof response === 'string') return response.length
  try {
    const s = JSON.stringify(response)
    return typeof s === 'string' ? s.length : 0
  } catch {
    return 0
  }
}

export function readRow(payload, now) {
  try {
    if (payload === null || typeof payload !== 'object') return null
    const tool = payload.tool_name
    if (tool !== READ && tool !== SNIPPET) return null
    const input = payload.tool_input !== null && typeof payload.tool_input === 'object' ? payload.tool_input : {}
    const isRead = tool === READ
    let ts = null
    try {
      ts = now instanceof Date ? now.toISOString() : new Date(now).toISOString()
    } catch {
      ts = null
    }
    return {
      ts,
      session: str(payload.session_id),
      agent_id: str(payload.agent_id),
      agent_type: str(payload.agent_type) ?? 'main',
      tool,
      path: isRead ? str(input.file_path) : null,
      symbol: isRead ? null : str(input.qualified_name),
      chars: responseChars(payload.tool_response),
      partial: isRead && (input.offset != null || input.limit != null),
      cwd: str(payload.cwd),
    }
  } catch {
    return null
  }
}

export function mainCheckout(projectDir) {
  return String(projectDir).replace(/\/\.worktrees\/[^/]+.*$/, '')
}

export function logPath(projectDir) {
  return mainCheckout(projectDir) + '/.claude/.cache/reads.jsonl'
}
