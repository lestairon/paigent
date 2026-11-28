// Golden files of the agent text form (S49 Task 1, spec §3.1, R1): paneText and --pane output,
// byte for byte. Written once from the unchanged code with PANE_TEXT_WRITE=1; never rewritten.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'pane-text')

export function golden(name, text) {
  const p = join(DIR, name)
  if (process.env.PANE_TEXT_WRITE === '1') writeFileSync(p, text)
  assert.equal(text, readFileSync(p, 'utf8'), name)
}
