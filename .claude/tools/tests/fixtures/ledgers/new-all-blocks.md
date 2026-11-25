# SDD ledger — plan: docs/superpowers/plans/2026-11-25-example.md

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| plan | planner | opus | 100,000 | 600 s |
| T1 | implementer | opus | 10,000 | 100 s |
| T2 | implementer | opus | 20,000 | 200 s |
| T3 | implementer | sonnet | 30,000 | 300 s |
| T4 | implementer | sonnet | 40,000 | 400 s |
| T5 | implementer | opus | 50,000 | 500 s |

## Tasks
- Task 1: complete (commits a..b, review clean)
- Task 2: complete (commits b..c, review clean)
- Task 4: complete (commits c..d, review clean)
- Task 3: superseded by 4, 5

## Attempts
| task | try | kind | fault | prep | why |
|---|---|---|---|---|---|
| T1 | 1 | first | — | | first pass |
| T2 | 1 | first | | | first pass |
| T2 | 2 | fix | unit | | a unit failed |
| T3 | 1 | first | | | first pass |
| T3 | 2 | fix | context | stale | brief was stale |
| T3 | 3 | split | | | too large |
| T4 | 1 | first | | | first pass |
| T5 | 1 | first | | used | first pass |
| T5 | x | bogus | | | malformed row |

## Summary
- did: built the blocks
- found: one thing
- differs: nothing
- open: none
- safe: yes

## History
- 2026-11-25 09:00 plan committed
- 2026-11-25 10:30 task 3 split into 4 and 5
- 2026-11-25 reviewer approved task 4
