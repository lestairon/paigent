// What one or more orchestrator session transcripts (JSONL text of <session id>.jsonl) cost:
// turns, wait-only turns and their reads, agent returns, printed script results, advisor calls
// with their context, own and owner text, thinking, context at start and close, unattributed
// growth and re-writes. Definitions: plan docs/superpowers/plans/
// 2026-11-25-orchestrator-cost-and-review-gaps.md, Context "Orchestrator measures" and "Harness
// facts" (S32). No IO, never throws; code is read only to classify a wait and never returned.
//
// parseSession keeps script code for in-process classification; it must never be printed.
// A repeated line (same uuid) counts once. Its tool results are those of the session's own REPL
// and Poll calls. orchestratorMeasures also counts an entry that a later session repeats once
// (turns by id, results by tool use id, returns by task id, the rest by time and size).
// Timestamps are epoch ms. Token estimates are chars / 3.6, summed first and then rounded.

import { rewrites, inWindow, REWRITE_CAUSES } from './transcript-measures.mjs'

const CHARS_PER_TOKEN = 3.6
const SCRIPT_TOOLS = new Set(['REPL', 'Poll'])
const TASK_ID = /<task-id>([\s\S]*?)<\/task-id>/

const isObject = (x) => x !== null && typeof x === 'object'
const objects = (x) => (Array.isArray(x) ? x.filter(isObject) : [])
const str = (x) => (typeof x === 'string' ? x : '')
const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0)
const jsonChars = (x) => (JSON.stringify(x) ?? '').length
const tokens = (chars) => Math.round(chars / CHARS_PER_TOKEN)
const sum = (list, of) => list.reduce((n, x) => n + num(of(x)), 0)

// The text of a content field that is a string or a list of parts.
function textOf(content) {
  return typeof content === 'string' ? content : objects(content).map((p) => str(p.text)).join('')
}

function emptySession() {
  return { turns: [], toolResults: [], notifications: [], owner: [], advisorResults: [], compacts: [] }
}

function readEntries(text) {
  const seen = new Set()
  const out = []
  for (const line of text.split(/\r?\n/)) {
    let o
    try {
      o = JSON.parse(line)
    } catch {
      continue
    }
    if (!isObject(o) || (o.uuid && seen.has(o.uuid))) continue
    if (o.uuid) seen.add(o.uuid)
    out.push(o)
  }
  return out
}

function contextOf(usage) {
  return num(usage.input_tokens) + num(usage.cache_read_input_tokens) + num(usage.cache_creation_input_tokens)
}

// Adds one assistant entry to its turn. Entries of one message id accumulate their blocks; usage,
// model and time come from the last entry that has usage.
function addAssistant(o, turns, scriptIds, out) {
  const message = o.message
  if (!isObject(message) || o.isVirtual || message.model === '<synthetic>') return
  const id = message.id || o.uuid
  if (!id) return
  const ts = Date.parse(o.timestamp)
  let t = turns.get(id)
  if (!t) {
    t = {
      id, ts, model: message.model ?? null, usage: null, ctx: null, tools: [],
      hasText: false, serverTool: false, advisor: 0, thinking: 0, ownChars: 0,
    }
    turns.set(id, t)
  }
  if (isObject(message.usage)) {
    t.ts = ts
    t.model = message.model ?? null
    t.usage = message.usage
    t.ctx = contextOf(message.usage)
    t.thinking = num(message.usage.output_tokens_details?.thinking_tokens)
  } else if (t.usage === null) {
    t.ts = ts
  }
  for (const block of objects(message.content)) {
    if (block.type === 'text') {
      t.ownChars += str(block.text).length
      if (str(block.text).trim() !== '') t.hasText = true
    } else if (block.type === 'tool_use') {
      t.tools.push({ name: str(block.name), code: block.name === 'REPL' ? str(block.input?.code) : '' })
      t.ownChars += jsonChars(block.input)
      if (block.id && SCRIPT_TOOLS.has(block.name)) scriptIds.add(block.id)
    } else if (block.type === 'server_tool_use') {
      t.serverTool = true
      if (block.name === 'advisor') t.advisor++
    } else if (block.type === 'advisor_tool_result') {
      out.advisorResults.push({ ts, chars: jsonChars(block.content) })
    }
  }
}

// An owner message typed as a user entry: string content, or text parts and no tool result.
function addUserText(o, out) {
  const content = o.message?.content
  if (o.isVirtual) return
  const parts = objects(content)
  const typed = typeof content === 'string' ||
    (parts.some((p) => p.type === 'text') && !parts.some((p) => p.type === 'tool_result'))
  if (typed) out.owner.push({ ts: Date.parse(o.timestamp), chars: textOf(content).length })
}

// Agent returns and queued owner messages. The queue-operation copy of the same text is ignored.
function addQueued(o, out) {
  const a = o.attachment
  if (a?.type !== 'queued_command') return
  const ts = Date.parse(o.timestamp)
  const prompt = textOf(a.prompt)
  if (a.commandMode === 'task-notification') {
    out.notifications.push({ ts, taskId: prompt.match(TASK_ID)?.[1].trim() || null, chars: prompt.length })
  } else if (a.commandMode === 'prompt') {
    out.owner.push({ ts, chars: prompt.length })
  }
}

// Read from message.content only: the entry's toolUseResult field repeats the script's code.
function scriptResults(entries, scriptIds) {
  const out = []
  for (const o of entries) {
    if (o.type !== 'user') continue
    for (const part of objects(o.message?.content)) {
      if (part.type !== 'tool_result' || !scriptIds.has(part.tool_use_id)) continue
      out.push({ ts: Date.parse(o.timestamp), toolUseId: part.tool_use_id, chars: textOf(part.content).length })
    }
  }
  return out
}

export function parseSession(text) {
  try {
    if (typeof text !== 'string') return emptySession()
    const out = emptySession()
    const entries = readEntries(text)
    const turns = new Map()
    const scriptIds = new Set()
    for (const o of entries) {
      if (o.type === 'assistant') addAssistant(o, turns, scriptIds, out)
      else if (o.type === 'user') addUserText(o, out)
      else if (o.type === 'attachment') addQueued(o, out)
      else if (o.type === 'system' && o.subtype === 'compact_boundary') out.compacts.push(Date.parse(o.timestamp))
    }
    out.turns = [...turns.values()].sort((a, b) => (a.ts || 0) - (b.ts || 0))
    out.toolResults = scriptResults(entries, scriptIds)
    return out
  } catch {
    return emptySession()
  }
}

function isWaitTool(tool) {
  if (tool.name === 'Poll') return true
  return tool.name === 'REPL' && str(tool.code).includes('spawn-wait.mjs') && !tool.code.includes('Agent')
}

function isWaitOnly(turn) {
  return !turn.hasText && !turn.serverTool && objects(turn.tools).every(isWaitTool)
}

// The items no earlier session had; repeats inside one list are all kept.
function unseen(list, seen, key) {
  const out = list.filter((x) => !seen.has(key(x)))
  for (const x of out) seen.add(key(x))
  return out
}

const timeAndSize = (x) => x.ts + ':' + x.chars

// Re-writes of one session's neighbouring turns, counted when the later turn is not a repeat.
function addRewrites(total, session, fresh, window) {
  const timed = objects(session.turns)
    .filter((t) => isObject(t.usage) && Number.isFinite(t.ts))
    .sort((a, b) => a.ts - b.ts)
  for (let i = 1; i < timed.length; i++) {
    if (!fresh.has(timed[i])) continue
    const pair = rewrites({ turns: [timed[i - 1], timed[i]], compacts: session.compacts }, window)
    for (const cause of REWRITE_CAUSES) {
      total[cause].events += pair[cause].events
      total[cause].tokens += pair[cause].tokens
    }
  }
}

// Every counted item of the sessions inside the window, each once.
function gather(sessions, window) {
  const inside = (ts) => inWindow(ts, window?.from, window?.to)
  const within = (list) => objects(list).filter((x) => inside(x.ts))
  const seen = { turns: new Set(), results: new Set(), owner: new Set(), advisor: new Set(), notes: new Set() }
  const tasks = new Map()
  const all = {
    sessions: 0, turns: [], returns: [], printed: [], owner: [], advisorResults: [],
    compacted: false, rewrites: rewrites(null),
  }
  for (const s of objects(sessions)) {
    if (within(s.turns).length > 0) all.sessions++
    const fresh = unseen(objects(s.turns), seen.turns, (t) => t.id)
    addRewrites(all.rewrites, s, new Set(fresh), window)
    all.turns.push(...fresh.filter((t) => inside(t.ts)))
    all.printed.push(...unseen(within(s.toolResults), seen.results, (r) => r.toolUseId))
    all.owner.push(...unseen(within(s.owner), seen.owner, timeAndSize))
    all.advisorResults.push(...unseen(within(s.advisorResults), seen.advisor, timeAndSize))
    const notes = within(s.notifications)
    all.returns.push(...unseen(notes.filter((n) => !n.taskId), seen.notes, timeAndSize))
    for (const n of notes) if (n.taskId && !tasks.has(n.taskId)) tasks.set(n.taskId, n)
    if (Array.isArray(s.compacts) && s.compacts.some(inside)) all.compacted = true
  }
  all.returns.push(...tasks.values())
  return all
}

function summarize(all) {
  const waits = all.turns.filter(isWaitOnly)
  const timed = all.turns.filter((t) => Number.isFinite(t.ctx)).sort((a, b) => (a.ts || 0) - (b.ts || 0))
  const advised = timed.filter((t) => t.advisor > 0).map((t) => t.ctx)
  const returnTokens = tokens(sum(all.returns, (x) => x.chars))
  const printedTokens = tokens(sum(all.printed, (x) => x.chars))
  const resultTokens = tokens(sum(all.advisorResults, (x) => x.chars))
  const ownTokens = tokens(sum(all.turns, (t) => t.ownChars))
  const ownerTokens = tokens(sum(all.owner, (x) => x.chars))
  const contextStart = timed.length > 0 ? timed[0].ctx : null
  const contextClose = timed.length > 0 ? timed[timed.length - 1].ctx : null
  const growth = timed.length > 0 && !all.compacted ? contextClose - contextStart : null
  const attributed = returnTokens + printedTokens + resultTokens + ownTokens + ownerTokens
  return {
    sessions: all.sessions,
    turns: all.turns.length,
    waitOnly: waits.length,
    waitReads: sum(waits, (t) => t.ctx),
    returns: all.returns.length,
    returnTokens,
    printedTokens,
    advisor: {
      calls: sum(all.turns, (t) => t.advisor),
      ctxMin: advised.length > 0 ? Math.min(...advised) : null,
      ctxMax: advised.length > 0 ? Math.max(...advised) : null,
      resultTokens,
    },
    ownTokens,
    ownerTokens,
    thinking: sum(all.turns, (t) => t.thinking),
    contextStart,
    contextClose,
    growth,
    unattributed: growth === null ? null : growth - attributed,
    rewrites: all.rewrites,
  }
}

// `sessions` is a list of parseSession results; `window` is { from, to } as in transcript-measures.
// The result's `sessions` counts the inputs with at least one turn in the window. Context at
// start and close are those of the earliest and latest turn over all of them.
export function orchestratorMeasures(sessions, window) {
  try {
    return summarize(gather(sessions, window))
  } catch {
    return summarize(gather([]))
  }
}
