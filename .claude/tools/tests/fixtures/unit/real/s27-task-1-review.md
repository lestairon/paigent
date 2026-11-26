# Task 1 review: Cargo-gate decision module

Commit range: bcd393e..6ea1644 (6ea1644 feat(hooks): cargo-gate decision module, splitter exported from paid-run (S27 Task 1))
Verdict: changes_requested
full check: EXIT=0

## Hard checks
- Full check, run by the reviewer from the worktree root: `node --test '.claude/tools/tests/*.test.mjs'` 821 tests, 821 pass, 0 fail, EXIT=0; `backlog-check --check --root <wt>` "36 items, no contradictions" EXIT=0; `preflight --root <wt>` "configuration matches the repo" EXIT=0, no `- ✗` line. — check: hard
- paid-run.mjs diff is exactly `function split` -> `export function split`; paid-run.test.mjs not in the diff. — check: hard
- pinned_values_unplanned: none. The only new constant, `MAX_DEPTH = 5`, is the plan's "up to depth 5". — check: hard
- Files changed are exactly the three the task names. — check: hard

## Findings

### Critical
none

### Important
- Shell reserved words cause a silent allow in the run worktree. The splitter leaves `if`, `then`, `else`, `elif`, `while`, `until`, `do`, `{` and `!` as a segment's first word, and `programIndex` stops on them. Probed against the committed module with cwd `/w/run` and LIVE: `if cargo t; then echo; fi`, `for x in a; do cargo t; done`, `{ cargo t; }` and `! cargo t` all return `allow`. The same cause breaks the cd walk, because `walk` only checks `words[0] === 'cd'`, so `if cd /w/run; then cargo t; fi` run from elsewhere is not tracked. Agents write these commands routinely, and this is exactly the case the gate exists for, so it breaks the Review Focus "fail-safe direction": a silent allow on a cargo command in the run worktree. Fix: skip leading reserved words (`{ ( ! if then else elif while until do`) in `programIndex` and before the cd/pushd check (also inside nested strings), and add a test row for each. The plan's mechanical wrapper list in `cargoProgram` contributed, but the `hasCargo` interface ("some segment runs cargo as its program") covers these cases, so the gap is in the unit. — check: soft
- The header comment does not name the blind spots the Review Focus requires. The Review Focus says "A wrapper not on the list (`xargs cargo`, `make` calling cargo, a script) is a blind spot, named in the module's header comment next to the splitter's." The header names a script file, `"$(...)"`, variable indirection and `env -C`. It does not name `xargs`, `make` or wrappers off the list in general (probed: `xargs cargo t` and `sudo cargo t` give allow), and it does not cross-reference paid-run's splitter blind spots. I graded this important because the Review Focus states it as a deliverable. — check: soft
- summary open: "none" is wrong. The reserved-word gap and the missing header blind spots are open. — check: soft

### Minor
- `builtin cd /w/run && cargo t` run from `/elsewhere` gives allow, because `builtin cd` is not walked. It is rare; name it in the header with the other blind spots. — check: soft
- `echo "$(cargo t)"` allows (the splitter keeps the quoted substitution as one word). This is already named in the header, so no change is needed; recorded for completeness. — check: soft

## Coverage of the brief's rows
I read the committed test file. It has every Step 2 row, including the ruling rows (`/w/run-old`, `.worktrees/S9-x` as cwd and through `cd`, the `rel/path` marker, `CARGO_TARGET_DIR`), `cd "$X"`, `cd ~` with HOME `/w/run`, both `--manifest-path` forms, the mention rows, the program-position rows, the insideWorktree and parseMarker rows, and the never-throws rows. It also asserts a non-empty `why` on every deny and ask. The fail-safe rows are correct: bad and dead markers give ask, an unknown `cd -` or `$X` gives ask, the catch path gives ask, and deny happens only with a live marker plus a cargo segment inside the worktree.

## Summary check
- did: accurate.
- found: accurate as written; the reviewed summary adds the reserved-word gap.
- differs: accurate. Nested strings are detected only in program position, and there are extra rows.
- open: wrong (see the Important finding above).
- safe: accurate. No cargo was run, paid-run.test.mjs is unchanged and passes, and no pinned values changed.

fault: unit

## Summary
did: cargo-gate.mjs judges a command against the run marker (allow/deny/ask, strongest over cargo segments, cd/pushd walk, bash -c/eval recursion, manifest-path); paid-run's split exported
found: the brief's Global Constraints were not quoted; spawn-wait reads marker text, so the marker carries the status line despite the "empty" instruction; the splitter leaves shell reserved words (if/then/do/{/!) as a segment's first word, so program position and the cd walk miss cargo after them
differs: nested shell/eval strings are detected only in program position (not anywhere in a segment as in paid-run), and the decision rows go beyond the brief's list
open: reserved-word prefixes (if/then/else/elif/while/until/do/{/!) give a silent allow for cargo in the run worktree; the header does not name xargs, make, sudo or builtin cd as blind spots as the Review Focus requires
safe: no cargo run, paid-run.test.mjs unchanged and passing, no pinned values changed


---

# Re-review of fix round 1 (S27 Task 1), range 6ea1644..26fd96d
Verdict: approved
full check: EXIT=0

## Hard checks
- Full check, run by the reviewer from the worktree root: `node --test '.claude/tools/tests/*.test.mjs'` 846 tests, 846 pass, 0 fail; `backlog-check --check --root <wt>` "36 items, no contradictions"; `preflight --root <wt>` "configuration matches the repo", no `- ✗` line. All three exit 0. — check: hard
- The fix commit touches only `.claude/tools/lib/cargo-gate.mjs` and `.claude/tools/tests/cargo-gate.test.mjs` (plus the ledger). paid-run.mjs and paid-run.test.mjs are untouched in this range. — check: hard
- pinned_values_unplanned: none. The only new constant is the `RESERVED` set, which is the word list the review asked for; `MAX_DEPTH = 5` is unchanged. — check: hard

## Verification of the findings
- Important 1 (reserved words): fixed. `programIndex` skips `RESERVED`, and `walk` skips leading reserved words (and one `builtin`) before the cd/pushd check, at every depth. I probed the committed module with a live marker: `if ! cargo t; then :; fi`, `while ! cd /w/run; do :; done; cargo t` from /elsewhere, `{ builtin cd /w/run; cargo t; }` from /elsewhere, `time cargo t`, `case x in x) cargo t;; esac`, `f() { cargo t; }; f`, `(((((((cd /w/run; cargo t)))))))` all give deny. `if grep cargo x; then echo; fi`, `git commit -m "if cargo t"`, `echo { cargo` and `{ echo cargo; }` stay allow, so no deny on a mention. The 25 new rows cover each reserved word, the cd walk after them, the bash -c nesting, and the allow rows. — check: hard
- Important 2 (header blind spots): fixed. The header now names xargs, sudo, doas, make or script files, parallel, watchexec, command cd, command pushd, the quoted substitution, variable indirection, aliases, env -C, text piped into a shell, and the splitter's own blind spots. Probed: `xargs cargo t` and `command cd /w/run && cargo t` give allow as documented. — check: hard
- Minor (builtin cd): fixed. `builtin cd` and `builtin pushd` are walked (rows present, probe gives deny). — check: hard
- Summary open: the earlier "none" was wrong, the reserved-word gap is now closed, and `open: none` is now right except for the minor below.

## Findings
### Critical
none
### Important
none
### Minor
- `function f { cargo t; }` (the keyword form without parentheses) from inside the run worktree gives allow, because `function` is the segment's program and `f { cargo t` follows. The `f() { ...; }` and `function f() { ...; }` forms deny. The header's "an inline function body is split as its own segments, so cargo there is seen" is therefore slightly broader than true; adding `function` to the blind-spot line, or skipping `function <name>` in `programIndex`, would close it. Not blocking. — check: soft
- `builtin builtin cd ...` (a doubled builtin) allows. Silly input; no action. — check: soft

## Summary check
- did: accurate.
- found: accurate, with one exception. "inline function bodies (all deny)" misses `function f { cargo t; }` (see Minor).
- differs: none, accurate.
- open: "none" is right for the plan's findings; the `function f {` form is a small unnamed gap.
- safe: accurate. I checked the diff: no cargo was run by the commit, paid-run files are not in the range, no pinned values changed.

fault: —

## Summary
did: cargo gate skips leading reserved words ({ ( ! if then else elif while until do) before the program check and the cd walk at every depth and skips builtin before cd/pushd; the header lists the blind spots; 25 new rows
found: the splitter catches unquoted backticks, case arms, here-document bodies and f() { } bodies; `function f { cargo t; }` (no parentheses) still allows and is not named in the header; command cd, xargs, sudo, make, env -C and text piped into a shell allow and are named
differs: none
open: the `function name { ... }` keyword form is an unnamed minor blind spot
safe: no cargo run, paid-run.mjs and its tests untouched, no pinned values changed; 846-test suite, backlog-check and preflight all exit 0
