# Task 1 review: parse deferred records beside the item (S25)

Range: bc2014b..HEAD (one commit, 6d645c9). The package file is named review-bc2014b..158beb3.diff, but HEAD is 6d645c9 and the range holds only that commit. I reviewed the git range.

## Full check (run by the reviewer)
- `node --test '.claude/tools/tests/*.test.mjs'`: 602 pass, 0 fail, EXIT=0
- `node .claude/tools/backlog-check.mjs --check --root <worktree>`: "backlog: 35 items, no contradictions", EXIT=0
- `node .claude/tools/preflight.mjs --root <worktree>`: "configuration matches the repo", EXIT=0

## Spec compliance
- Files: only `lib/deferred-records.mjs` (new), `lib/backlog-load.mjs` (`loadRecords` added, `loadItems` body unchanged, header updated as Step 4 asks) and the new test. No existing test, `backlog-parse.mjs` or forbidden file is touched.
- `parseDeferred(text, { spec })` returns `{ records, problems }` with the record shape the Interfaces give (id, item, n, what, line, from{path,line,backfill}, touches{paths,sections,unknown}, rule, state{date,kind,by,reason}, leftBy). Problems carry 1-based lines. Records with any problem are left out. Input is coerced with `String(text ?? '')`, and an outer try keeps it from throwing.
- The regexes for the record line, state, left by, rule and section match the Context grammar exactly. The field regex is a superset (it also accepts `key:` with no value); an empty value then fails its own field check, so the accepted set does not grow.
- Tests cover everything Step 1 lists: the grammar example checked field by field (from.line 53, backfill, sections with spec, leftBy length, open and dismissed with its reason), taken by, no section and the section end, all 19 failing cases (each checked for exactly one problem, the line and no record), good after bad, CRLF, undefined, '' and a lone '## Deferred', loadRecords on two files and on a root with no items directory, and parseItem errors staying [].
- Review Focus: records stay out of `it.errors` (tested). The parser does not throw on the listed odd inputs. Each grammar rule has a passing case (the example plus a valid rule `R4.a-1_x`) and a failing case.

## Implementer's concerns, judged
- Test-first ordering not observed (the red run failed on the import): a process gap only. The tests check behaviour, not the import. Minor.
- The fence case: the brief does not say whether the fence sits before or inside a record. Testing both is the right call.
- Deviations: a `from:` path is stricter than the grammar (it also rejects whitespace and empty or `.` segments). This is consistent with the touches path rule and cannot reject anything Tasks 5-7 should produce. Allowing trailing spaces after `## Deferred` is a small leniency against "exactly". Skipping the required-field check on an already malformed record, and swallowing the fields of a broken record line, only reduce follow-on problem noise. All are acceptable. Tasks 5-7 must keep writing the strict form, and the report already flags this.

## Code quality
Clear and pure, with a small state machine. One misleading message: a field with no space after the colon (`  - from:x`) fails FIELD, then FIELD_LIKE reports it as "unknown key: from". It is still exactly one problem with the right line, so it is wrong text only.

## Critical
None.

## Important
None.

## Minor
- The red run was not test-first: the tests were written after the module.
- `  - from:x` (no space after the colon) is reported as "unknown key: from" instead of a format problem.
- `## Deferred` is matched after trimEnd, which is looser than the grammar's "exactly".

## Pinned values
No golden hash or cap constant changed.

MINOR: red run not test-first (module written before tests; red run failed on import)
MINOR: "  - from:x" (no space after colon) is reported as "unknown key: from", a misleading message
MINOR: "## Deferred" header matched after trimEnd, looser than the grammar's "exactly"
full_check: EXIT=0
VERDICT: approved
CRITICAL: 0
IMPORTANT: 0
PINNED_UNPLANNED: none
