# Branch review: F7 import tracks A, B and D

Range 97e46e4..2163f11 (2 tasks). Files: 26 new items F8..F33, regenerated .claude/backlog.md index, docs/research-plan-keys.md. No existing item edited.

## Task summaries
- T1 found: nothing; open: none — resolved (items in d72bc82 match the plan's map).
- T2 found: S91 closed, S92 planned in agent-world — verified, matches F23 depends; open: none — resolved.

## Focus
(a) Queue: top-level orders F21=50, F27=51, F28=52, F8=60, F9=61, F29=70, F33=71 (F5 existing). The first allowed step is F22 (M6, under F21, order 6): its depends F3 and F4 are closed. F23 (B1, order 8) comes next by order and is allowed once agent-world:S92 closes; until then the premise check holds it, as the plan intends (M4 belongs to agent-world). M6 then B1 order holds.
(b) No depends points to a later-ordered item except by design across tracks to earlier work (F13->F22, F31->F11/F14/F18/F19, F28->F27, criteria to their last step); none point downward in the queue. No duplicate top-level order. Every parent (F8, F21, F29) is kind step.
(c) No contradiction with CLAUDE.md or the rulings: M2=F2, M3=F3, M5=F4, M7=F5 in the keys doc; no research:R refs (C/E left to the research repo, prefix R, unmapped); S91/S92 verified by T2.
(d) T2's nit stands: the keys doc intro names B5 and D4 as top-level criteria but omits A1 (its row is correct). Minor, wording only.

## Findings
critical: none
important: none
minor:
- docs/research-plan-keys.md intro sentence on top-level criteria omits A1 (F9); the table row is right — check: soft

pinned_values_unplanned: none
full check: EXIT=0
amend: none
range: 97e46e4..2163f11
verdict: approved
fault: —
why: full check EXIT=0 (1881 tests pass); queue, depends, parents and owner rulings all hold; one wording nit only

## Summary
did: imported tracks A, B and D as F8..F33 (three umbrellas, top-level criteria F9/F27/F33, F28 top-level) with the backlog index and a key-to-id map doc
found: the first step the queue allows is F22 (M6); F23 (B1) waits on agent-world:S92, which is planned
differs: none
open: the keys doc intro omits A1 among top-level criteria (minor wording)
safe: records and docs only; no existing item edited; no pinned values
