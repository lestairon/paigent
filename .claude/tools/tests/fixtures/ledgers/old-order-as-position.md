# Progress: S21 order as position

## Cost
| step | agent | model | tokens | duration |
|---|---|---|---|---|
| task 1 | implementer | sonnet | 26276 | 31s |
| task 1 | reviewer | sonnet | 24566 | 12s |
| task 2 | implementer | opus | 55541 | 55s |
| task 2 | reviewer | opus | 33301 | 28s |
| task 3 | implementer | opus | 40941 | 43s |
| task 3 | reviewer | opus | 30517 | 19s |
| task 4 | implementer | opus | 49164 | 66s |
| task 4 | reviewer | opus | 30723 | 21s |
| task 5 | implementer | sonnet | 23069 | 23s |
| task 5 | reviewer | sonnet | 22326 | 11s |
| task 6 | implementer | sonnet | 26466 | 25s |
| task 6 | reviewer | sonnet | 22936 | 15s |
| planner | planner | opus | 126924 | 487s |
| branch | reviewer | opus | 52232 | 56s |

## Carried minors (deferred)
- No CLI test runs a warning through backlog-check: KNOWN_DUPLICATE_KEYS is empty, so only a unit test covers warnings (task 3/4 reviews).
- Two cousin groups can share a key, so one `known` entry would warn both (task 4 review); moot while the list is empty.
- S18's closed item still carries the old "+1, +2" ruling with no pointer to S21 (branch review minor 2).