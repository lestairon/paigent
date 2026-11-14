// Decides whether a shell command starts a paid run. Pure: no I/O.
//
// A command is split into segments on &&, ||, ;, |, a single &, newlines,
// unquoted parentheses and backticks. A single & inside 2>&1, &> or >& is
// not a separator. Text inside quotes stays inside its word, so a commit
// message that mentions run-real.sh is not a segment. The one exception is
// the string given to `bash -c`, `sh -c`, `zsh -c` or `eval`, which is itself
// scanned as a command.

const WRAPPERS = new Set(['sudo', 'env', 'setsid', 'nohup'])
const SHELLS = new Set(['bash', 'sh', 'zsh'])
const PAID_VERBS = new Set(['certify', 'run', 'resume'])
const MAX_DEPTH = 5

// → string[][] : segments, each a list of unquoted words.
function split(command) {
  const segments = []
  let words = []
  let word = null // null: no word open; '' : an open, empty word (e.g. "")
  const endWord = () => {
    if (word !== null) words.push(word)
    word = null
  }
  const endSegment = () => {
    endWord()
    if (words.length > 0) segments.push(words)
    words = []
  }
  const add = (c) => {
    word = (word ?? '') + c
  }

  let i = 0
  while (i < command.length) {
    const c = command[i]
    const next = command[i + 1]
    if (c === "'") {
      word = word ?? ''
      const end = command.indexOf("'", i + 1)
      const stop = end === -1 ? command.length : end
      word += command.slice(i + 1, stop)
      i = stop + 1
    } else if (c === '"') {
      word = word ?? ''
      i++
      while (i < command.length && command[i] !== '"') {
        if (command[i] === '\\' && i + 1 < command.length && '"\\$`'.includes(command[i + 1])) i++
        word += command[i]
        i++
      }
      i++
    } else if (c === '\\') {
      if (next === '\n') i += 2
      else {
        if (next !== undefined) add(next)
        i += 2
      }
    } else if (c === '&' && next === '&') {
      endSegment()
      i += 2
    } else if (c === '|') {
      endSegment()
      i += next === '|' ? 2 : 1
    } else if (c === '&') {
      const prev = command[i - 1]
      if (prev === '>' || prev === '<' || next === '>') {
        add(c)
        i++
      } else {
        endSegment()
        i++
      }
    } else if (c === ';' || c === '\n' || c === '(' || c === ')' || c === '`') {
      endSegment()
      i++
    } else if (c === ' ' || c === '\t' || c === '\r') {
      endWord()
      i++
    } else {
      add(c)
      i++
    }
  }
  endSegment()
  return segments
}

const isAssignment = (w) => /^[A-Za-z_][A-Za-z0-9_]*=/.test(w)
const endsWithPath = (w, name) => w === name || w.endsWith(`/${name}`)

// → { paid, why } for one segment's words, recursing into shell -c strings.
function checkSegment(words, depth) {
  let i = 0
  for (;;) {
    while (i < words.length && isAssignment(words[i])) i++
    const w = words[i]
    if (w === undefined) return { paid: false, why: '' }
    if (w === 'eval') {
      return depth < MAX_DEPTH ? scan(words.slice(i + 1).join(' '), depth + 1) : { paid: false, why: '' }
    }
    if (SHELLS.has(w)) {
      const flag = words[i + 1]
      if (flag !== undefined && /^-[A-Za-z]*c[A-Za-z]*$/.test(flag) && words[i + 2] !== undefined) {
        return depth < MAX_DEPTH ? scan(words[i + 2], depth + 1) : { paid: false, why: '' }
      }
      i++
      continue
    }
    if (WRAPPERS.has(w)) {
      i++
      // sudo -u USER / -g GROUP take a value; other flags stand alone.
      while (i < words.length && words[i].startsWith('-')) {
        i += w === 'sudo' && (words[i] === '-u' || words[i] === '-g') ? 2 : 1
      }
      continue
    }
    break
  }

  const program = words[i]
  const args = words.slice(i + 1)
  if (endsWithPath(program, 'run-real.sh') && PAID_VERBS.has(args[0])) {
    return { paid: true, why: `${program} ${args[0]} starts a paid run` }
  }
  if (endsWithPath(program, 'lab') && args.includes('--openrouter') && !args.includes('--dry-run')) {
    return { paid: true, why: `${program} --openrouter spends real money` }
  }
  return { paid: false, why: '' }
}

function scan(command, depth) {
  for (const words of split(command)) {
    const r = checkSegment(words, depth)
    if (r.paid) return r
  }
  return { paid: false, why: '' }
}

export function isPaidRun(command) {
  if (typeof command !== 'string') return { paid: false, why: '' }
  return scan(command, 0)
}
