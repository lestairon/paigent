// What one or more orchestrator session transcripts (JSONL text of <session id>.jsonl) cost:
// turns, wait-only turns and their reads, agent returns, printed script results, advisor calls
// with their context, own and owner text, thinking, context at start and close, unattributed
// growth and re-writes. Definitions: plan docs/superpowers/plans/
// 2026-11-25-orchestrator-cost-and-review-gaps.md, Context "Orchestrator measures" and "Harness
// facts" (S32). No IO, never throws; code is read only to classify a wait and never returned.
//
// parseSession keeps script code for in-process classification; it must never be printed.
// A repeated line (same uuid) counts once. Its tool results are those of the session's own REPL
// and Poll calls. orchestratorMeasures takes each session with its own window; what a later one
// repeats counts once (turns by id, results by tool use id, returns by task id, the rest by time
// and size).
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

const PASS_FIGURES = ['input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens']

// A turn with an advisor call runs several passes, listed in usage.iterations, and its top-level
// input figures sum the turn's own passes. Its context is that of the last pass that is the turn's
// own message (type 'message', not 'advisor_message') and carries all three input figures. Any
// other usage is returned as it is.
function ownUsage(usage) {
  const own = objects(usage.iterations)
    .filter((pass) => pass.type === 'message' && PASS_FIGURES.every((k) => Number.isFinite(pass[k])))
  const last = own[own.length - 1]
  if (!last) return usage
  const out = { ...usage }
  for (const k of PASS_FIGURES) out[k] = last[k]
  return out
}

// Adds one assistant entry to its turn. Entries of one message id accumulate their blocks; usage,
// model and time come from the last entry that has usage (its own pass, see ownUsage); ctx and
// re-writes read that usage.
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
    t.usage = ownUsage(message.usage)
    t.ctx = contextOf(t.usage)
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

// The time of the session's first turn whose own REPL code contains `match`, else null.
export function stepStart(session, match) {
  try {
    if (typeof match !== 'string' || match === '') return null
    const runs = (t) => objects(t.tools).some((x) => x.name === 'REPL' && str(x.code).includes(match))
    const times = objects(session?.turns).filter((t) => Number.isFinite(t.ts) && runs(t)).map((t) => t.ts)
    return times.length > 0 ? Math.min(...times) : null
  } catch {
    return null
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

// The same, but a key repeated inside the list also counts once.
function firstOfEach(list, seen, key) {
  return list.filter((x) => !seen.has(key(x)) && seen.add(key(x)))
}

const timeAndSize = (x) => x.ts + ':' + x.chars

// Re-writes of one session's neighbouring turns, counted when the later turn is one of `fresh`.
// The earlier turn of a pair may lie outside the window.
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

// What one session adds: its items inside its window that no earlier session had.
function contribution(session, inside, seen) {
  const within = (list) => objects(list).filter((x) => inside(x.ts))
  const notes = within(session?.notifications)
  return {
    turns: unseen(within(session?.turns), seen.turns, (t) => t.id),
    returns: [
      ...firstOfEach(notes.filter((n) => n.taskId), seen.tasks, (n) => n.taskId),
      ...unseen(notes.filter((n) => !n.taskId), seen.notes, timeAndSize),
    ],
    printed: unseen(within(session?.toolResults), seen.results, (r) => r.toolUseId),
    owner: unseen(within(session?.owner), seen.owner, timeAndSize),
    advisorResults: unseen(within(session?.advisorResults), seen.advisor, timeAndSize),
  }
}

// The token estimates of the items that enter the context.
function estimates(items) {
  return {
    returnTokens: tokens(sum(items.returns, (x) => x.chars)),
    printedTokens: tokens(sum(items.printed, (x) => x.chars)),
    resultTokens: tokens(sum(items.advisorResults, (x) => x.chars)),
    ownTokens: tokens(sum(items.turns, (t) => t.ownChars)),
    ownerTokens: tokens(sum(items.owner, (x) => x.chars)),
  }
}

// The turns that have a context, in time order.
function byContext(turns) {
  return turns.filter((t) => Number.isFinite(t.ctx)).sort((a, b) => (a.ts || 0) - (b.ts || 0))
}

// One counted session's growth and the part its items do not explain, or null when unknown. It runs
// to the session's last new turn with usage from its first one, or from that turn's predecessor in
// the session when an earlier entry counted the predecessor. `counted` holds the ids of the turns
// counted so far; a predecessor is never one of this entry's new turns.
function growthOf(items, session, counted, compacted) {
  const timed = byContext(items.turns)
  if (compacted || timed.length === 0) return null
  const whole = byContext(objects(session.turns))
  const prev = whole[whole.indexOf(timed[0]) - 1]
  const start = prev && counted.has(prev.id) ? prev : timed[0]
  const growth = timed[timed.length - 1].ctx - start.ctx
  return { growth, unattributed: growth - sum(Object.values(estimates(items)), (n) => n) }
}

// The times of an entry's first and last in-window turn; an entry with none sorts after the others.
function turnSpan({ session, window }) {
  const times = objects(session?.turns)
    .map((t) => t.ts)
    .filter((ts) => Number.isFinite(ts) && inWindow(ts, window?.from, window?.to))
    .sort((a, b) => a - b)
  return { first: times[0] ?? Number.MAX_VALUE, last: times[times.length - 1] ?? Number.MAX_VALUE }
}

// The entries by first, then last, in-window turn. Entries equal in both keep the order passed.
function inTurnOrder(entries) {
  return objects(entries)
    .map((entry) => ({ entry, ...turnSpan(entry) }))
    .sort((a, b) => a.first - b.first || a.last - b.last)
    .map((x) => x.entry)
}

// Every counted item of the entries, each once, and the growth of each counted session.
function gather(entries) {
  const seen = {
    turns: new Set(), tasks: new Set(), notes: new Set(), results: new Set(),
    owner: new Set(), advisor: new Set(),
  }
  const all = {
    turns: [], returns: [], printed: [], owner: [], advisorResults: [],
    growths: [], rewrites: rewrites(null),
  }
  for (const { session, window } of inTurnOrder(entries)) {
    const inside = (ts) => inWindow(ts, window?.from, window?.to)
    const items = contribution(session, inside, seen)
    for (const [kind, list] of Object.entries(items)) all[kind].push(...list)
    if (items.turns.length === 0) continue
    addRewrites(all.rewrites, session, new Set(items.turns), window)
    const compacted = Array.isArray(session.compacts) && session.compacts.some(inside)
    all.growths.push(growthOf(items, session, seen.turns, compacted))
  }
  return all
}

function summarize(all) {
  const waits = all.turns.filter(isWaitOnly)
  const timed = byContext(all.turns)
  const advised = timed.filter((t) => t.advisor > 0).map((t) => t.ctx)
  const { returnTokens, printedTokens, resultTokens, ownTokens, ownerTokens } = estimates(all)
  const known = all.growths.length > 0 && all.growths.every((g) => g !== null)
  return {
    sessions: all.growths.length,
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
    contextStart: timed.length > 0 ? timed[0].ctx : null,
    contextClose: timed.length > 0 ? timed[timed.length - 1].ctx : null,
    growth: known ? sum(all.growths, (g) => g.growth) : null,
    unattributed: known ? sum(all.growths, (g) => g.unattributed) : null,
    rewrites: all.rewrites,
  }
}

// `entries` is a list of { session, window }: a parseSession result and its own { from, to } as in
// transcript-measures (none: the whole session). Entries are taken by their first, then last,
// in-window turn. The result's `sessions` counts the entries that add an in-window turn no earlier
// entry had. Growth and unattributed are the sums of those sessions' own values (see growthOf), null
// when one of them has a compaction in its window or no new turn with usage. Context at start and
// close are those of the earliest and latest counted turn.
export function orchestratorMeasures(entries) {
  try {
    return summarize(gather(entries))
  } catch {
    return summarize(gather([]))
  }
}
