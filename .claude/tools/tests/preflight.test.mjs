import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkConfig } from '../lib/preflight-rules.mjs'

const TOP = new Set(['CLAUDE.md', 'docs', 'crates', '.claude'])
const present = new Set([
  'docs/design/real.md',
  '.claude/agents/reviewer.md',
  '.claude/hooks/ok.sh',
  '.claude/hooks/plain.sh',
  'crates',
  'crates/core',
])
const exists = (p) => TOP.has(p) || present.has(p)
const isExecutable = (p) => p === '.claude/hooks/ok.sh'

const check = (files) => checkConfig({ files, exists, isExecutable })
const rules = (findings) => findings.map((f) => f.rule)

const skill = (extra = '', front = 'name: s\ndescription: d\n') => ({
  path: '.claude/skills/s/SKILL.md',
  text: `---\n${front}---\n${extra}`,
})
const agent = (body = 'output-contract: report\n', front = 'name: a\ndescription: d\ntools: Read\n') => ({
  path: '.claude/agents/a.md',
  text: `---\n${front}---\n${body}`,
})
const rule = (front) => ({ path: '.claude/rules/r.md', text: `---\n${front}---\nbody\n` })
const settings = (command) => ({
  path: '.claude/settings.json',
  text: JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command }] }] } }),
})

test('a clean set of files has no findings', () => {
  const files = [
    { path: 'CLAUDE.md', text: 'See `docs/design/real.md` and `crates/`.\n' },
    skill('agent: reviewer\n'),
    agent(),
    rule('paths:\n  - crates/core/**\n'),
    settings('bash "$CLAUDE_PROJECT_DIR/.claude/hooks/plain.sh"'),
  ]
  assert.deepEqual(check(files), [])
})

test('an empty repo with no skills, agents or rules has no findings', () => {
  assert.deepEqual(check([{ path: 'CLAUDE.md', text: 'nothing here\n' }]), [])
})

test('missing-path: a backticked repo path that does not exist is reported with file and path', () => {
  const f = check([{ path: 'CLAUDE.md', text: 'See `docs/gone.md`.\n' }])
  assert.deepEqual(rules(f), ['missing-path'])
  assert.equal(f[0].file, 'CLAUDE.md')
  assert.match(f[0].message, /docs\/gone\.md/)
})

test('missing-path: a path inside a fenced code block is still checked', () => {
  const f = check([{ path: '.claude/links.md', text: 'run:\n```\nsee `docs/gone.md` first\n```\n' }])
  assert.deepEqual(rules(f), ['missing-path'])
})

test('missing-path: skills, agents and rules are scanned too', () => {
  const f = check([
    skill('`docs/a.md`\n'),
    agent('output-contract: x\n`docs/b.md`\n'),
    { path: '.claude/rules/r2.md', text: '---\npaths:\n  - crates/**\n---\n`docs/c.md`\n' },
  ])
  assert.deepEqual(rules(f), ['missing-path', 'missing-path', 'missing-path'])
})

test('missing-path: a template with <, a glob, a variable, a URL and a bare word are not paths', () => {
  const text = [
    '`docs/superpowers/plans/<date>-<slug>.md`',
    '`docs/*.md`',
    '`docs/$X/y.md`',
    '`https://example.com/docs/x`',
    '`nothing`',
    '`other/thing.md`', // first segment is not a top-level entry
    '`~/projects/x/y`',
  ].join('\n')
  assert.deepEqual(check([{ path: 'CLAUDE.md', text }]), [])
})

test('missing-path: a trailing line number or slash does not make an existing path missing', () => {
  const text = '`docs/design/real.md:12` `docs/design/` `./docs/design/real.md`'
  const present2 = new Set([...present, 'docs/design'])
  const f = checkConfig({ files: [{ path: 'CLAUDE.md', text }], exists: (p) => TOP.has(p) || present2.has(p) })
  assert.deepEqual(f, [])
})

test('missing-path: files that are not scanned are ignored', () => {
  assert.deepEqual(check([{ path: 'docs/other.md', text: '`docs/gone.md`' }]), [])
})

test('unknown-agent: "agent: x" and "spawn `x`" naming no agent file are reported', () => {
  const f = check([skill('agent: nobody\nthen spawn `ghost` here\nagent: reviewer\n')])
  assert.deepEqual(rules(f), ['unknown-agent', 'unknown-agent'])
  assert.match(f[0].message, /nobody/)
  assert.match(f[1].message, /ghost/)
})

test('unknown-agent: built-in agent types are not reported', () => {
  assert.deepEqual(check([skill('agent: Explore\nspawn `general-purpose`\n')]), [])
})

test('bad-frontmatter: a skill without name or description', () => {
  assert.deepEqual(rules(check([skill('', 'name: s\n')])), ['bad-frontmatter'])
  assert.deepEqual(rules(check([skill('', 'description: d\n')])), ['bad-frontmatter'])
  assert.deepEqual(rules(check([{ path: '.claude/skills/s/SKILL.md', text: 'no frontmatter\n' }])), ['bad-frontmatter'])
})

test('bad-frontmatter: an agent missing name, description, tools or the output-contract line', () => {
  assert.deepEqual(rules(check([agent('output-contract: x\n', 'description: d\ntools: Read\n')])), ['bad-frontmatter'])
  assert.deepEqual(rules(check([agent('output-contract: x\n', 'name: a\ntools: Read\n')])), ['bad-frontmatter'])
  assert.deepEqual(rules(check([agent('output-contract: x\n', 'name: a\ndescription: d\n')])), ['bad-frontmatter'])
  const f = check([agent('no contract here\n')])
  assert.deepEqual(rules(f), ['bad-frontmatter'])
  assert.match(f[0].message, /output-contract/)
})

test('rule-without-paths: no paths list, an empty one, and a glob whose prefix directory is missing', () => {
  assert.deepEqual(rules(check([rule('description: x\n')])), ['rule-without-paths'])
  assert.deepEqual(rules(check([rule('paths:\ndescription: x\n')])), ['rule-without-paths'])
  const f = check([rule('paths:\n  - gone/dir/**/*.rs\n')])
  assert.deepEqual(rules(f), ['rule-without-paths'])
  assert.match(f[0].message, /gone\/dir/)
})

test('rule-without-paths: a glob with no literal prefix, quoted globs and inline lists pass', () => {
  assert.deepEqual(check([rule('paths:\n  - "**/*.rs"\n')]), [])
  assert.deepEqual(check([rule("paths:\n  - 'crates/**'\n  - docs/*.md\n")]), [])
  assert.deepEqual(check([rule('paths: ["crates/**", "docs/**"]\n')]), [])
})

test('hook-not-found: a script under .claude/ that does not exist', () => {
  const f = check([settings('bash "$CLAUDE_PROJECT_DIR/.claude/hooks/gone.sh"')])
  assert.deepEqual(rules(f), ['hook-not-found'])
  assert.equal(f[0].file, '.claude/settings.json')
  assert.match(f[0].message, /\.claude\/hooks\/gone\.sh/)
})

test('hook-not-found: a script run directly must be executable, one run through bash need not be', () => {
  assert.deepEqual(rules(check([settings('"$CLAUDE_PROJECT_DIR/.claude/hooks/plain.sh"')])), ['hook-not-found'])
  assert.deepEqual(check([settings('"$CLAUDE_PROJECT_DIR/.claude/hooks/ok.sh"')]), [])
  assert.deepEqual(check([settings('bash "$CLAUDE_PROJECT_DIR/.claude/hooks/plain.sh"')]), [])
})

test('hook-not-found: a command with no .claude script, and invalid JSON, are handled', () => {
  assert.deepEqual(check([settings('echo hi')]), [])
  assert.deepEqual(rules(check([{ path: '.claude/settings.json', text: '{ nope' }])), ['hook-not-found'])
})

test('hook-not-found: both quoting forms of $CLAUDE_PROJECT_DIR are checked', () => {
  const inside = 'bash "$CLAUDE_PROJECT_DIR/.claude/hooks/gone.sh"'
  const outside = 'bash "$CLAUDE_PROJECT_DIR"/.claude/hooks/gone.sh'
  const braces = 'bash "${CLAUDE_PROJECT_DIR}"/.claude/hooks/gone.sh'
  for (const c of [inside, outside, braces]) assert.deepEqual(rules(check([settings(c)])), ['hook-not-found'], c)
  const okOutside = 'bash "$CLAUDE_PROJECT_DIR"/.claude/hooks/plain.sh'
  assert.deepEqual(check([settings(okOutside)]), [])
  // run directly, the closing-quote form still needs the executable bit
  assert.deepEqual(rules(check([settings('"$CLAUDE_PROJECT_DIR"/.claude/hooks/plain.sh')])), ['hook-not-found'])
  assert.deepEqual(check([settings('"$CLAUDE_PROJECT_DIR"/.claude/hooks/ok.sh')]), [])
})

test('rule-without-paths: an unindented list, a scalar glob and brace globs in inline lists are read', () => {
  assert.deepEqual(check([rule('paths:\n- crates/**\n- docs/*.md\n')]), [])
  assert.deepEqual(check([rule('paths: crates/**/*.rs\n')]), [])
  assert.deepEqual(check([rule('paths: "crates/**"\n')]), [])
  assert.deepEqual(check([rule('paths: [crates/{core,x}/**, docs/**]\n')]), [])
  // the prefix of `crates/{core,x}/**` is `crates`, so a bad second glob is still caught
  const f = check([rule('paths: [crates/**, gone/{a,b}/**]\n')])
  assert.deepEqual(rules(f), ['rule-without-paths'])
  assert.match(f[0].message, /gone/)
  assert.deepEqual(rules(check([rule('paths: gone/**\n')])), ['rule-without-paths'])
})

test('missing-path: ../ paths, #anchors, :line:col suffixes and path::symbol are not findings', () => {
  const text = '`../a/b` `docs/design/real.md#section` `docs/design/real.md:12:5` `docs/design/real.md::symbol` `docs/design/real.md#L3-L9`'
  assert.deepEqual(check([{ path: 'CLAUDE.md', text }]), [])
  // and an anchor or line suffix does not hide a missing file
  assert.deepEqual(rules(check([{ path: 'CLAUDE.md', text: '`docs/gone.md#top` `docs/gone2.md:1:2`' }])), ['missing-path', 'missing-path'])
})

test('unknown-agent: model names are not agents', () => {
  assert.deepEqual(check([skill('Never spawn `fable` or `opus`; spawn `Sonnet`, spawn `haiku`.\n')]), [])
})

// --- CLI ---------------------------------------------------------------

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'preflight.mjs')
const run = (root, ...args) => {
  const r = spawnSync(process.execPath, [CLI, '--root', root, ...args], { encoding: 'utf8' })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const put = (root, rel, text) => {
  const p = join(root, rel)
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, text)
}

test('CLI: a stale reference exits 1 naming file and path; removing it exits 0, quietly with --quiet', () => {
  const root = mkdtempSync(join(tmpdir(), 'preflight-'))
  mkdirSync(join(root, 'docs'))
  put(root, 'CLAUDE.md', 'See `docs/gone.md`.\n')
  const bad = run(root)
  assert.equal(bad.code, 1)
  assert.match(bad.out, /^- ✗ CLAUDE\.md: missing-path — .*docs\/gone\.md/m)

  put(root, 'CLAUDE.md', 'Nothing to see.\n')
  const ok = run(root, '--quiet')
  assert.equal(ok.code, 0)
  assert.equal(ok.out, '')
  assert.equal(run(root).code, 0)
  assert.notEqual(run(root).out, '')
})

test('CLI: hook scripts are checked for existence and, when run directly, for the executable bit', () => {
  const root = mkdtempSync(join(tmpdir(), 'preflight-'))
  put(root, 'CLAUDE.md', 'x\n')
  put(root, '.claude/hooks/direct.sh', '#!/bin/sh\n')
  put(root, '.claude/settings.json', JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: 'command', command: '$CLAUDE_PROJECT_DIR/.claude/hooks/direct.sh' }] }] } }))
  chmodSync(join(root, '.claude/hooks/direct.sh'), 0o644)
  const bad = run(root)
  assert.equal(bad.code, 1)
  assert.match(bad.out, /hook-not-found/)
  chmodSync(join(root, '.claude/hooks/direct.sh'), 0o755)
  assert.equal(run(root).code, 0)
})

test('CLI: includes the ✗ lines of backlog-check --check and does not rewrite the index', () => {
  const root = mkdtempSync(join(tmpdir(), 'preflight-'))
  put(root, 'CLAUDE.md', 'x\n')
  put(root, '.claude/backlog/items/S1.md', '---\nid: S1\n')
  const r = run(root)
  assert.equal(r.code, 1)
  assert.match(r.out, /^- ✗ .*S1/m)
  assert.equal(existsSync(join(root, '.claude/backlog.md')), false)
})

test('CLI: --exit-zero prints the findings but exits 0; without it the same repo exits 1', () => {
  const root = mkdtempSync(join(tmpdir(), 'preflight-'))
  mkdirSync(join(root, 'docs'))
  put(root, 'CLAUDE.md', 'See `docs/gone.md`.\n')
  const zero = run(root, '--quiet', '--exit-zero')
  assert.equal(zero.code, 0)
  assert.match(zero.out, /^- ✗ CLAUDE\.md: missing-path — .*docs\/gone\.md/m)
  assert.equal(run(root, '--quiet').code, 1)
})

test('missing-path: a tool named in a ${CLAUDE_PROJECT_DIR} command is checked word by word', () => {
  const f = check([skill('Run `node ${CLAUDE_PROJECT_DIR}/.claude/tools/nope.mjs --check`.\n')])
  assert.deepEqual(rules(f), ['missing-path'])
  assert.match(f[0].message, /`\.claude\/tools\/nope\.mjs`/)
  assert.deepEqual(check([skill('Run `node ${CLAUDE_PROJECT_DIR}/.claude/agents/reviewer.md --check` and `bash $CLAUDE_PROJECT_DIR/.claude/hooks/ok.sh`.\n')]), [])
})

test('a command is checked word by word but templates, home paths and URLs are skipped', () => {
  assert.deepEqual(check([skill('`git worktree add .worktrees/<id> -b step/<id>` `ls -d ~/x/y` `see https://e.com/a` `cat docs/design/real.md`\n')]), [])
  assert.deepEqual(rules(check([skill('`cat docs/design/real.md docs/gone.md`\n')])), ['missing-path'])
})

test('CLI: a usage error exits 2', () => {
  assert.equal(run(tmpdir(), '--bogus').code, 2)
})

test('configured artifact paths: default-root text and specs glob give no finding when the configured dirs exist', () => {
  const paths = { plans: 'w/plans', specs: 'w/specs', ledger: 'w/led' }
  const have = new Set(['docs', 'w', 'w/plans', 'w/specs', 'w/led', '.claude', '.superpowers'])
  const ex = (p) => have.has(p)
  const files = [agent('See `docs/superpowers/plans/` and `.superpowers/sdd/x.md`.\noutput-contract: r\n'), rule('paths: ["docs/superpowers/specs/**"]\n')]
  assert.deepEqual(checkConfig({ files, exists: ex, isExecutable, paths }), [])
  // paths omitted: the existing findings are unchanged
  assert.deepEqual(rules(checkConfig({ files, exists: ex, isExecutable })), ['missing-path', 'missing-path', 'rule-without-paths'])
  // configured dir absent: still a finding
  const ex2 = (p) => p !== 'w/plans' && ex(p)
  assert.deepEqual(rules(checkConfig({ files: [files[0]], exists: ex2, isExecutable, paths })), ['missing-path'])
})
