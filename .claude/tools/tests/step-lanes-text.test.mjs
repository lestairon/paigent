// Pins the /step text for lanes (spec §8.4 to §8.9; plan
// docs/superpowers/plans/2026-11-26-lanes.md, S26). Presence and placement of
// wording, plus one run of the prescribed lock form through the cargo gate;
// the behaviour of /step is checked by the first runs (spec §10.1).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { cargoDecision } from '../lib/cargo-gate.mjs'
import { checkConfig } from '../lib/preflight-rules.mjs'

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
const skill = read('../../skills/step/SKILL.md')

function section(text, start, end) {
  const a = text.indexOf(start)
  if (a < 0) return ''
  const b = text.indexOf(end, a + start.length)
  return b < 0 ? '' : text.slice(a, b)
}
const flat = (s) => s.replace(/\s+/g, ' ')

const approval = flat(section(skill, '10. **Approval**', '## 3. Owner decisions'))

test('approval writes parallel: on both children of an owner-named pair', () => {
  assert.ok(approval, 'section 2.10')
  assert.ok(approval.includes('names the pair') || approval.includes('owner names'), 'the owner names the pair')
  for (const w of ['parallel:', 'files they share', 'merge order', 'both children', 'approval commit']) {
    assert.ok(approval.includes(w), w)
  }
})

test('the one-off adds parallel: to an older umbrella before the second lane starts', () => {
  for (const w of ['one-off', 'before the second lane starts', "owner's yes"]) {
    assert.ok(approval.includes(w), w)
  }
})

test('section 2 ends with the Lanes paragraph', () => {
  assert.ok(approval.includes('**Lanes.**'))
})

const lanes = flat(section(skill, '**Lanes.**', '## 3. Owner decisions'))
const worktreeItem = flat(section(skill, '1. Create the worktree', '2. In the worktree'))

test('a lane has its own worktree, cut from a main that holds its dependencies, and its own target directory', () => {
  assert.ok(lanes, 'the Lanes paragraph')
  assert.ok(lanes.includes('holds all its dependencies') || lanes.includes('every part it depends on'), 'dependencies on main')
  for (const w of ['one worktree per', 'target directory', 'CARGO_TARGET_DIR']) {
    assert.ok(lanes.includes(w), w)
  }
})

test('two concurrent full checks are measured once and a lock serializes builds that do not fit', () => {
  for (const w of ['lanes-build-measure.md', 'flock', 'builds: serialized', 'once per machine']) {
    assert.ok(lanes.includes(w), w)
  }
})

test('the measurement samples machine memory while both runs are live and fits at 20% left', () => {
  for (const w of [
    'While both runs are live',
    'samples `/proc/meminfo` every two seconds and keeps the lowest `MemAvailable`',
    "each run's wall time and result, `MemTotal`, the lowest `MemAvailable`",
    'whether either run failed for lack of memory',
    'both pass and the lowest `MemAvailable` stays at or above 20% of `MemTotal`',
  ]) {
    assert.ok(lanes.includes(w), w)
  }
  for (const w of ['/usr/bin/time', 'GNU', 'peak']) assert.ok(!lanes.includes(w), `not ${w}`)
})

test('the prescribed full-check lock leaves cargo in sight of the paid-run gate', () => {
  const form = '(flock 9 && <full check>) 9><repo root>/.worktrees/.full-check.lock'
  assert.ok(lanes.includes(`\`${form}\``), 'the lock form')
  assert.ok(lanes.includes('never as a `flock <lock> <command>` prefix'), 'no prefix form')
  assert.ok(!lanes.includes('flock <repo root>'), 'the prefix form is gone')
  const command = form.replace('<full check>', 'node --version && cargo test').replace('<repo root>', '/repo')
  const marker = { kind: 'live', worktree: '/repo/.worktrees/run', pid: 4242 }
  assert.equal(cargoDecision({ command, cwd: marker.worktree, home: '/home/u', marker }).decision, 'deny')
})

test('section 2.1 cuts a lane worktree only when what its part depends on is on main', () => {
  assert.ok(worktreeItem, 'section 2.1')
  for (const w of ['lane', 'depends on']) {
    assert.ok(worktreeItem.includes(w), w)
  }
})

test('the builds: line goes on main in its own commit and each lane reads the repo root copy', () => {
  for (const w of [
    'on `main` in its own commit',
    'the umbrella item and `.claude/backlog.md`',
    '--root <repo root>` (write mode, exit 0)',
    'before the second lane starts its first task',
    "reads the `builds:` line from the repo root's copy of the umbrella item before it spawns an agent that runs a full check",
    'not as a link',
    'its spawn prompt says so',
  ]) {
    assert.ok(lanes.includes(w), w)
  }
})

test('the measurement uses a detached throwaway worktree of the sibling lane branch, never its checkout', () => {
  for (const w of [
    "never runs in the sibling lane's checkout",
    'git worktree add .worktrees/<id>-measure <sibling lane branch> --detach',
    'git worktree remove .worktrees/<id>-measure',
    "that worktree's own default target directory",
  ]) {
    assert.ok(lanes.includes(w), w)
  }
  assert.ok(!lanes.includes('in both worktrees at once'), 'no run in the two lane worktrees')
})

const planner = read('../../agents/planner.md')
const sectionTwo = flat(section(skill, '## 2. Plan', '## 3. Owner decisions'))
const plannerLanes = flat(section(planner, '**Lanes.**', '**Run safety.**'))

test('lane rules: one economy or saboteur scope lane, a paid run alone, named cap rises', () => {
  for (const w of [
    'economy or saboteur scope',
    'at most one lane',
    'paid run',
    'runs alone',
    'no lane builds',
    'cap rise',
    '.claude/rules/prompts.md',
  ]) {
    assert.ok(lanes.includes(w), w)
  }
  for (const w of ['/usr/bin/time', 'peak']) assert.ok(!lanes.includes(w), `not ${w}`)
})

test('section 2 stops a second economy or saboteur scope lane for the owner before any task', () => {
  assert.ok(sectionTwo, 'section 2')
  const sentence = sectionTwo.split('. ').find((s) => s.includes('economy or saboteur scope') && s.includes('sibling lane is in flight'))
  assert.ok(sentence, 'one sentence names the sibling lane in flight and the scope')
  assert.ok(sentence.includes('stop'), 'the same sentence stops')
})

test('the planner names a lane cap rise as an Owner decisions ruling', () => {
  assert.ok(plannerLanes, 'the planner Lanes paragraph, before Run safety')
  for (const w of ['parallel:', 'cap rise', '## Owner decisions', 'persona', 'context cap']) {
    assert.ok(plannerLanes.includes(w), w)
  }
})

const reviewer = read('../../agents/reviewer.md')
const sectionSeven = flat(section(skill, '## 7. Merge', '## 8. Report'))
const catchUp = flat(section(skill, '**Catch-up.**', 'In the checkout that has'))

function inOrder(text, words) {
  let at = 0
  for (const w of words) {
    const i = text.indexOf(w, at)
    assert.ok(i >= 0, `${w}, after what precedes it`)
    at = i + w.length
  }
}

test('section 7 opens with a Catch-up paragraph before the merge command', () => {
  assert.ok(catchUp, 'the Catch-up paragraph')
  assert.ok(sectionSeven, 'section 7')
  const a = sectionSeven.indexOf('**Catch-up.**')
  const b = sectionSeven.indexOf('git merge --no-ff step/')
  assert.ok(a >= 0 && b > a, 'Catch-up comes before the merge command')
  assert.ok(!catchUp.includes('git merge --no-ff step/'), 'no merge command in the paragraph')
})

test('the catch-up merges main, re-measures pins, regenerates, checks, reviews and repeats, in order', () => {
  inOrder(catchUp, [
    'merge', 'main', 'not a rebase',
    're-measure', 'pinned',
    'regenerate',
    '.claude/backlog.md',
    'full check',
    'sonnet', 'opus',
    'other lane', '## Summary',
    'saboteur',
    'repeat',
  ])
})

test('the catch-up names its conflicts, pins, stops, record and commit', () => {
  assert.ok(catchUp.includes('never by hand') || catchUp.includes('never resolved by hand'), 'never by hand')
  for (const w of [
    'implementer',
    'git merge --abort',
    'generated',
    'plan revision',
    'Pinned values',
    'cap',
    '## History',
    'catch-up-<k>-report.md',
    'committed on the lane branch before',
    'safe:',
    'line on the umbrella item on its branch',
  ]) {
    assert.ok(catchUp.includes(w), w)
  }
  inOrder(catchUp, ['economy', 'stop'])
  inOrder(catchUp, ['## Measures', 'not re-run'])
})

test('the reviewer has a Catch-up review paragraph after Branch review', () => {
  const a = reviewer.indexOf('**Branch review.**')
  const b = reviewer.indexOf('**Catch-up review.**')
  assert.ok(a >= 0 && b > a, 'Catch-up review comes after Branch review')
  const para = flat(section(reviewer, '**Catch-up review.**', '\n\n'))
  assert.ok(para, 'the Catch-up review paragraph')
  for (const w of ['catch-up', 'other lane', 'pinned', 'economy or saboteur scope', 'catch-up-<k>-review.md']) {
    assert.ok(para.includes(w), w)
  }
})

const base = flat(section(skill, '**Base check.**', 'In the checkout that has'))
const item2 = flat(section(skill, '2. Stop and report if the item has no', '3. **A split under review.**'))
const closeOut = flat(section(skill, '## 6. Close-out', '## 7. Merge'))
const report = flat(skill.slice(skill.indexOf('## 8. Report')))

test('section 7 checks the catch-up base is the tip of main before the merge command', () => {
  assert.ok(base, 'the Base check paragraph')
  assert.ok(sectionSeven, 'section 7')
  for (const w of ['git log --oneline step/<id>-<slug>..main', 'tip', 'catch up again']) {
    assert.ok(base.includes(w), w)
  }
  assert.ok(!base.includes('git merge --no-ff step/'), 'no merge command in the paragraph')
  inOrder(sectionSeven, ['**Catch-up.**', '**Base check.**', 'git merge --no-ff step/'])
})

test('section 1 item 2 still refuses a second session on the same id', () => {
  assert.ok(item2, 'section 1 item 2')
  for (const w of ['parallel:', 'same id', 'refuse']) assert.ok(item2.includes(w), w)
})

test('two in flight: owner stops together, the first eligible pair, and the lanes marks', () => {
  assert.ok(lanes, 'the Lanes paragraph')
  for (const w of [
    'owner stop',
    'together',
    'first eligible pair',
    'merges second',
    'wall clock',
    'summed durations',
    'catch-up',
    'collision',
    'section 8',
  ]) {
    assert.ok(lanes.includes(w), w)
  }
  inOrder(lanes, ['economy', 'first'])
})

test('nothing in the Lanes paragraph waits for S9 to name a pair', () => {
  assert.ok(lanes, 'the Lanes paragraph')
  for (const w of ['on hold', 'wait for S9']) assert.ok(!lanes.includes(w), `not ${w}`)
})

test('section 6 points the lane that merges second to the Lanes paragraph', () => {
  assert.ok(closeOut, 'section 6')
  for (const w of ['merges second', '**Lanes.**']) assert.ok(closeOut.includes(w), w)
})

test('section 8 asks the lane that merges second about two lanes and writes the umbrella marks on main', () => {
  assert.ok(report, 'section 8')
  for (const w of [
    'can I track two lanes?',
    'merges second',
    'umbrella',
    'lanes marks',
    '`lanes-build-measure.md`',
    'owner answer',
  ]) {
    assert.ok(report.includes(w), w)
  }
  assert.ok(!report.includes('[lanes-build-measure.md]'), 'no evidence link to the measure file')
})

// Branch fix wave 1 (branch-review.md findings 1 to 5, the task-2 merge order, two minors).
const lanesPara = flat(section(skill, '**Lanes.** A **lane**', '## 3. Owner decisions'))
const item3 = flat(section(skill, '3. Spawn `planner` with the item path', '4. If `premise`'))
const item5 = flat(section(skill, '5. Run `validate-plan.mjs', '6. Set the item'))
const spawnWait = flat(section(skill, '**Spawn and wait.**', '## 5. Whole-branch review'))
const resume = flat(section(skill, '**Resume and printing.**', '## 1. Premise'))
const measures = flat(section(skill, '**Measures.**', '**History.**'))

test('a sibling lane is in flight by its worktree, and its item and plan are read there', () => {
  assert.ok(lanesPara, 'the Lanes paragraph')
  for (const w of [
    'A sibling lane is **in flight** when `git worktree list` shows a worktree on `step/<sibling id>-*` and the sibling\'s item at the repo root is not `closed`',
    'read in that worktree',
    'no sibling lane is in flight while it runs',
  ]) {
    assert.ok(lanesPara.includes(w), w)
  }
  assert.ok(!lanesPara.includes('no sibling lane is in progress'), 'not in progress on main')
  assert.ok(item3.includes("the sibling's worktree path"), '2.3 passes the worktree path')
  for (const w of ['sibling lane is in flight', 'in its worktree', 'once more after 2.6', 'both stop']) {
    assert.ok(item5.includes(w), w)
  }
  assert.ok(plannerLanes.includes('in flight') && plannerLanes.includes('worktree'), 'the planner reads the sibling in its worktree')
})

test('measure and catch-up spawns follow Spawn and wait with their own markers and reports', () => {
  for (const w of [
    '`impl-measure-<try>.done` (report `lanes-build-measure.md`)',
    '`impl-catchup-<k>-<try>.done` (report `catch-up-<k>-report.md`)',
    '`rev-catchup-<k>-<try>.done` (report `catch-up-<k>-review.md`)',
    'ends with a `## Summary` block',
    'at most 3, then the step stops',
    'cost row',
  ]) {
    assert.ok(spawnWait.includes(w), w)
  }
  for (const w of ['-measure-', '-catchup-<k>-']) assert.ok(resume.includes(w), w)
  for (const w of ['impl-measure-<try>.done', 'ending with a `## Summary` block']) assert.ok(lanesPara.includes(w), w)
  for (const w of ['impl-catchup-<k>-<try>.done', 'rev-catchup-<k>-<try>.done']) assert.ok(catchUp.includes(w), w)
})

test('the catch-up reviewer model, the sibling summary source, and the merge without a commit', () => {
  for (const w of [
    '`sonnet` unless the catch-up diff touches economy or saboteur scope, then `opus`',
    'at the repo root once it has merged, else in its worktree',
    'the last `## Summary` of its latest `task-<N>-review.md` there, else "none yet"',
    'git merge --no-ff --no-commit main',
  ]) {
    assert.ok(catchUp.includes(w), w)
  }
  assert.ok(!catchUp.includes('if only pins moved'), 'no model gap')
  inOrder(catchUp, ['--no-commit', 'regenerate', '.claude/backlog.md', 'commit the merge'])
})

test('appended backlog lines are joined at catch-up, and only the first lane adds the S19 measure line', () => {
  for (const w of ['.claude/backlog/items/', 'only added lines', "keeping both sides' lines", 'any other conflict']) {
    assert.ok(catchUp.includes(w), w)
  }
  assert.ok(measures.includes("only the lane first in its `parallel:` line's merge order"), 'S19 line once per pair')
})

test('the merge order breaks a tie by the lower order, and main commits name their paths', () => {
  assert.ok(approval.includes('then the economy lane first (spec §8.7), then the lower `order`'), '2.10')
  assert.ok(sectionSeven.includes('then the economy lane first, then the lower `order`'), 'section 7')
  assert.ok(lanesPara.includes('names each path it records'), 'commits on main')
})

test("section 1 item 2 keeps the second-lane sentence outside the ancestors parenthesis", () => {
  const a = item2.indexOf("(the item's ancestors")
  assert.ok(a >= 0, 'the ancestors parenthesis')
  const paren = item2.slice(a, item2.indexOf(')', a))
  assert.ok(!paren.includes('second lane'), 'no second lane inside the parenthesis')
  assert.ok(item2.includes('A second lane is admitted by its `parallel:` line'), 'the sentence')
  assert.ok(item2.includes('its scope check comes in 2.5, after its plan exists'), 'the scope check')
})

test('2.1 names the measurement worktree as the one exception', () => {
  for (const w of ['works only there', 'build-measurement', '.worktrees/<id>-measure']) {
    assert.ok(worktreeItem.includes(w), w)
  }
})

test('the measurement spawn prompt names both worktrees', () => {
  assert.ok(lanesPara.includes("spawn prompt names both worktrees' absolute paths"), 'both paths')
  assert.ok(!lanesPara.includes('.worktrees/lanes-measure'), 'no fixed name')
})

test('no backticked .worktrees path in SKILL.md is reported missing', () => {
  const findings = checkConfig({
    files: [{ path: '.claude/skills/step/SKILL.md', text: skill }],
    exists: (p) => p === '.worktrees' || existsSync(fileURLToPath(new URL('../../../' + p, import.meta.url))),
    isExecutable: () => true,
  })
  const bad = findings.filter((f) => f.rule === 'missing-path' && f.message.includes('.worktrees/'))
  assert.deepEqual(bad, [])
})

test('a run that fails for another reason writes no builds: line', () => {
  for (const w of [
    'They do not fit when either run failed for lack of memory',
    'measures nothing: write no `builds:` line',
    'measure again with the next `<try>`',
  ]) {
    assert.ok(lanesPara.includes(w), w)
  }
})

test('section 4 points a lane to the measurement and the builds: line', () => {
  const sec4 = flat(section(skill, '## 4. Tasks', 'For each task, in order:'))
  for (const w of ['**Lanes.**', 'build measurement', 'the `builds:` line']) {
    assert.ok(sec4.includes(w), w)
  }
})

test('a catch-up fix loop has at most 3 rounds, the third a tier up', () => {
  for (const w of ['fix rounds number at most 3, then the step stops', 'the third round moves up a tier']) {
    assert.ok(spawnWait.includes(w), w)
  }
})

test('the catch-up merge commit has its own message', () => {
  const msg = 'Merge main <short sha> into step/<id>-<slug> (catch-up <k>)'
  assert.ok(catchUp.includes(msg), 'the message')
  assert.ok(catchUp.indexOf(msg) > catchUp.indexOf('commit the merge'), 'after commit the merge')
})

test("a stopped lane reads the sibling's progress.md in the sibling's worktree until it merges", () => {
  assert.ok(lanesPara.includes("in the sibling's worktree until the sibling merges, at the repo root after"), 'where')
})
