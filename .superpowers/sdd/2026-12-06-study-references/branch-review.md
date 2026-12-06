# Branch review — F34 study references (M7)

Range: 1d5bd9ac763afc42e44b0eb443d0c1b6c6e6ece7..7ee6280339cf8bf5da96b24f4515a8f965d934c1 (4 tasks, all approved).

## Checks run
- Full check (backlog-check, validate-plan, node --test): EXIT=0, 1913 tests, 1913 pass, 0 fail.
- `node scripts/study-refs.mjs --scan` at HEAD: exit 0; code 282, link 1, listed 3, metric 45, not-prose 4117, path 7, prefixed 2363, quote 31, total 6849, binary skipped 0, checked 74 ids against agent-world, no reference, no unknown. Every scan line is in the evidence file study-refs-scan.txt and the file has no scan line the run lacks; the file adds only a legend after a separator line.
- docs/studies over the range: 60 files changed, all .md (0 non-md); `cmp` of old blob with new blob minus "agent-world:" gives 0 differences in all 60; 2363 insertions (git shortstat 1193 lines changed). No prefix inside a fence, an inline code span, a link target or a URL (own script: 0 hits). One prefix in a blockquote line: logic-layer-plans/study.md:181, the study-authored question prefixed by the orchestrator's ruling; no owner-prompt quote is prefixed.
- .claude/framework.json: unchanged. Files changed outside docs/studies: scripts/lib/study-refs.mjs, scripts/study-refs.mjs, scripts/study-refs-leave.json, two tests under .claude/tools/tests/, the evidence file. Nothing under .claude/ names scripts/study-refs except the two new tests. No item, fixture or pipeline text edited.
- Manifest: framework.json includes tools/, agents/, skills/ and excludes tools/tests/, so the two new tests never ship to install targets; scripts/ is outside it. Other .claude/ mentions of scripts/ (settings.json:63 and paid-run.mjs name agent-world's run-real.sh; pass-usage, spawn-label, transcript-measures cite study scripts in comments; view-paths.mjs ALLOWED_TOP lists 'scripts/' as a viewable top dir) none reads scripts/study-refs*.
- No `### Rule trace` in the plan: findings carry the check tag alone.
- agent-world: `git status --short` in /home/lestairon/projects/agent-world is empty (clean). It is read only through siblingLookup (task 2 review).

## Focus (a): F5 studies clause
F5 Met when: "closed S items stay in agent-world, the studies here cite their evidence as agent-world: references, and no S id is reused here." The evidence proves: no token in docs/studies is classed reference; every one of 2363 prefixed ids (74 distinct) exists in agent-world. It does not prove that no bare citation is left: 4486 tokens stay bare by ruling (not-prose 4117 in non-md data, code 282 incl. the fenced prose S13 at economy-levers/notes.md:268 and S9/P2 at trial/m5.md:60, metric 45, quote 31 owner prompts, path 7, listed 3, link 1). It says nothing about the other two clauses (S items staying in agent-world; no S id reused here). The owner can mark the studies clause met if those bare classes are accepted as by design; the legend states them honestly.

## Focus (c): stale statements of the old rule
- Plan line 17, ruling (c): still states the `-<lowercase>` slug path rule (S9-v0-e-world-substance) that the code no longer has, and does not say link text is a reference or that study.md:181 was prefixed. A reader rebuilding the classifier from the plan would rebuild the rule that hid four citations: misleading. Needs a dated amendment ruling line in the plan's ledger (not only a History line).
- Plan line 15, ruling (a): cites `.worktrees/S9-v0-e-world-substance` as a path example; accurate as a path (has a '/'), not misleading.
- Plan line 112, Interfaces: "two entries" (three are needed).
- The plan's Task 3 wording comparing insertions with the dry-run line total.
- Item F5/F34 text and the evidence file do not state the old rule (evidence legend describes the path class by its examples only). Task-1/3 reports and reviews name the old rule as history, which is accurate in context.

## Task summaries: found and open lines
- T1 found (cross-row code-span pairing masked prose): resolved in the T1 fix commit 143009e (block-bounded grouping; my code-span check finds 0 prefixes in code). T1 open (dead pre): deferred list below.
- T2 found (three leave entries, not two): resolved in scripts/study-refs-leave.json; the plan text is the open part (below). T2 found ("checked: 0 ids"): resolved, HEAD scan checks 74. T2 open: none beyond the T1 minor.
- T3 found (four citations hidden as path): resolved in d975af2 (prefixed; path class 7). T3 open: none.
- T4 found (study.md:181 study-authored quote; legend overclaim): resolved in 7ee6280 (prefixed; legend rewritten). Bare ids in fences and code stay by ruling (legend names them). T4 open: none.

## Focus (f): minors for deferred records
- dead variable `pre` at .claude/tools/tests/study-refs.test.mjs:134 — trivial; worth a one-line deferred record only if no tidy step is planned; low value.
- --leave/--root as the last argument (scripts/study-refs.mjs): at HEAD it does not throw; `--leave` or `--root` with no value is silently ignored and a dry-run runs (exit 0). Either way no usage error: worth a deferred record (a tool the owner runs takes a missing value without a word).
- plan Interfaces "two entries" (docs/superpowers/plans/2026-12-06-study-references.md:112) — fold into the plan amendment; no record.
- plan wording comparing insertion count with dry-run line total (same plan, Task 3) — fold into the amendment; no record.
- task-4-report.md "every file" wording — cosmetic, no record.

## Findings
critical: none
important:
- Plan ruling (c) (docs/superpowers/plans/2026-12-06-study-references.md:17) still states the dropped `-<lowercase>` path rule and omits the link-text and study.md:181 rulings; the committed plan misleads a reader on what the code does. Add a dated amendment ruling. Task 3's re-review rated this minor; it is raised here because the branch review is the last gate before the plan becomes record and this rule is what hid four citations. — check: soft
minor:
- Plan Interfaces line 112 says two leave entries; three are committed. — check: soft
- Plan Task 3 compares insertions with the dry-run line total. — check: soft
- scripts/study-refs.mjs: --leave or --root with no value is silently ignored (exit 0 dry-run), no usage error. — check: soft
- dead variable pre at .claude/tools/tests/study-refs.test.mjs:134. — check: soft
- task-4-report.md "every file" wording. — check: soft

pinned_values_unplanned: none

full check: EXIT=0
amend: none
range: 1d5bd9ac763afc42e44b0eb443d0c1b6c6e6ece7..7ee6280339cf8bf5da96b24f4515a8f965d934c1
verdict: changes_requested
fault: input
why: all hard checks pass (EXIT=0, 1913 tests, 0 strip differences, scan matches evidence) but the committed plan's ruling (c) still states the dropped path rule

## Summary
did: scripts/study-refs.mjs and its pure lib classify every S<n> in docs/studies, prefix 2363 agent-world item citations in 60 .md files, and the evidence file records a scan with 0 reference tokens and 74 ids checked against agent-world
found: the plan's path rule hid four citations and was dropped; link text is a reference; one study-authored blockquote line was prefixed; 4486 tokens stay bare by ruling (non-md, code, metric, owner quotes, paths, listed, link)
differs: ruling (c) path rule, link text and the study.md:181 quote depart from the plan, and the plan text was not amended; leave file holds three entries, not two; --leave option added
open: plan amendment for ruling (c), Interfaces and Task 3 wording; deferred record for --leave/--root with no value being silently ignored; F5's other two clauses are not shown by this evidence
safe: framework.json unchanged, scripts/ outside the manifest and unread by .claude/, agent-world clean, no pinned values touched

## Re-review 1

Scope: commit f38d819 only (docs/superpowers/plans/2026-12-06-study-references.md); the earlier finding (plan ruling (c) states the dropped rule, counts stale). Compared with scripts/lib/study-refs.mjs and study-refs-scan.txt, not memory.

Checks:
- Rules vs code: the new orchestrator ruling (line 18) says (i) path = file extension after the token or a "/" before it (lib isPath: `/\.[A-Za-z]/` on post, "/" in pre unless ID_JOIN; no slug rule), so S18-style, S15-sized, S25-sized are references (confirmed prefixed in replay.md:149, study.md:181, returns-and-orchestrator.md:162); (ii) link text is a reference, targets bare (isPath cuts at "](", masks marks "](...)" as link; scan shows link 1); (iii) quote class 31 tokens, all in session-ideas/study.md (counted from the scan: 31 quote lines, one file); (iv) fenced S13 and inline-code S9/P2 stay bare (scan legend names both under code). All match.
- Counts: leave file has three entries and the scan lists 3 listed; Interfaces line 113 now says three. Insertions 2358 (task-3 report), 2362 (task 3 fix), 2363 (scan evidence) and dry-run changed lines 1187 (task-2/3 reports) match the Task 3 Review Focus (line 43) and Task 3 Step 2 (line 132) wording, which now says insertions are not equal to changed lines. 1191 after the fix is consistent (1187 plus the four moved lines); not independently re-run.
- Plan-wide search for "-<lowercase>", "equal the dry-run", "two entries", "32", "31": "equal the dry-run" and "two entries" are gone; the only "32"/"31" hits are the quote count 31 (lines 17, 18, correct) and the sh file count 31 (line 53, unrelated). The "-<lowercase>" slug rule still appears in ruling (c) (line 17), but the paragraph ends "(amended 2026-12-06, see the amendment ruling below)" and line 18 withdraws it by name, so the plan as a whole does not contradict the built result.
- validate-plan.mjs: exit 0.

Findings:
critical: none
important: none
minor:
- Ruling (c) (plan line 17) keeps the withdrawn "-<lowercase>" slug rule and the "S9-v0-e-world-substance" example in its body; the amendment pointer sits at the paragraph end and the correction is in a separate ruling on the next line. A reader of line 17 alone is misled; accurate once line 18 is read. A struck-through or edited line 17 would be clearer. — check: soft

pinned_values_unplanned: none

full check: not run (scoped re-review; not asked)
amend: none
range: 7ee6280339cf8bf5da96b24f4515a8f965d934c1..f38d81913d87f9ca56fe6daad5625412357b9f1f
verdict: approved
fault: —
why: the amended plan states the rules the code follows (extension-or-slash path, link text a reference, 31 owner quotes, three leave entries, 2358/2362/2363 insertions vs changed lines); validate-plan exit 0; only a minor stale-body note remains

## Summary
did: re-reviewed f38d819: the plan's ruling (c) amendment, Interfaces leave-entry count, Task 3 Review Focus and Step 2 wording against the built lib and the scan evidence
found: the amended plan matches the code and the scan on every rule and count; the old slug rule text remains in ruling (c)'s body with a pointer to its withdrawal
differs: none
open: ruling (c)'s body still reads the withdrawn slug rule (minor); the --leave/--root silent-ignore deferral from the earlier review is unchanged
safe: docs-only plan change; no source, economy, saboteur scope or pinned values touched
