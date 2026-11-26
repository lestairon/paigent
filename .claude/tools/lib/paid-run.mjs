// Decides whether a shell command starts a paid run. Pure: no I/O.
//
// Within a segment the check is positional-free: a word ending in run-real.sh
// or run-worlds.sh followed by certify, run or resume, or a `lab` word with --openrouter and no
// --dry-run, is paid wherever it sits. Known false positive, accepted:
// `cat scripts/run-real.sh run`.
//
// A command is split into segments on &&, ||, ;, |, a single &, newlines,
// unquoted parentheses and backticks. A single & inside 2>&1, &> or >& is
// not a separator. Text inside quotes stays inside its word, so a commit
// message that mentions run-real.sh is not a segment. The one exception is
// the string given to `bash -c`, `sh -c`, `zsh -c` or `eval`, which is itself
// scanned as a command.
//
// A text scanner cannot see: variable indirection (`S=scripts/run-real.sh; $S
// run`), `script -c`, `tmux new …`, `ssh host '…'`, or a script file that is
// written and then run.

const SHELLS = new Set(['bash', 'sh', 'zsh'])
const PAID_VERBS = new Set(['certify', 'run', 'resume'])
// Launchers whose run, certify and resume forms spend money. run-worlds.sh
// starts run-real.sh for every world in a set; its check form is free.
const LAUNCHERS = ['run-real.sh', 'run-worlds.sh']
// `cargo run --bin=lab` and `-p=lab` spell the program inside the flag.
const isLab = (w) => endsWithPath(w.replace(/^(--bin|--package|-p)=/, ''), 'lab')
const MAX_DEPTH = 5

// → string[][] : segments, each a list of unquoted words.
export function split(command) {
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

const endsWithPath = (w, name) => w === name || w.endsWith(`/${name}`)
const NOT_PAID = { paid: false, why: '' }

// → { paid, why } for one segment's words. No list of wrapper programs: any
// word of the segment may be the program, so `timeout 5 x`, `nice -n 10 x`,
// `{ x; }`, `cargo run --bin lab` and `x>log` are all seen. Shell -c strings
// and eval are scanned recursively.
function checkSegment(words, depth) {
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (w === 'eval' && depth < MAX_DEPTH) {
      const r = scan(words.slice(i + 1).join(' '), depth + 1)
      if (r.paid) return r
    }
    if (SHELLS.has(w) && depth < MAX_DEPTH) {
      for (let k = i + 1; k < words.length && words[k].startsWith('-'); k++) {
        if (/^-[A-Za-z]*c[A-Za-z]*$/.test(words[k]) && words[k + 1] !== undefined) {
          const r = scan(words[k + 1], depth + 1)
          if (r.paid) return r
          break
        }
      }
    }
    if (LAUNCHERS.some((l) => endsWithPath(w, l)) && words[i + 1] !== undefined) {
      // a redirect glued to the verb (`run>log`) is not part of the verb
      const verb = words[i + 1].replace(/[0-9]*[<>&].*$/, '')
      if (PAID_VERBS.has(verb)) return { paid: true, why: `${w} ${verb} starts a paid run` }
    }
  }
  if (words.some(isLab) && words.includes('--openrouter') && !words.includes('--dry-run')) {
    return { paid: true, why: 'lab --openrouter starts a paid run and spends real money' }
  }
  return NOT_PAID
}

function scan(command, depth) {
  for (const words of split(command)) {
    const r = checkSegment(words, depth)
    if (r.paid) return r
  }
  return NOT_PAID
}

export function isPaidRun(command) {
  if (typeof command !== 'string') return { paid: false, why: '' }
  return scan(command, 0)
}
