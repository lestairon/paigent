# Speculation and parallel-parts study — marks fixed before any data was read
Written: 2026-11-24T08:41Z (original file lost when the scratchpad was cleared; restored verbatim at 2026-11-24T13:51:31.869Z, before either study agent reported)

Question: can the /step pipeline go faster by (a) starting task N+1's implementer while task N is in review ("speculation"), on a separate worktree, and (b) running independent child steps of a split at once ("parallel lanes")? At what token cost and risk?

Marks:
- M1 First-pass clean rate: share of tasks whose first review needed no fix round, across every ledger with data. Descriptive.
- M2 Time: simulated wall-clock saving of task-level speculation on replayed ledgers. Worth building only if >= 20% of the task loop.
- M3 Waste: tokens spent on speculative runs that would be thrown away (predecessor needed a fix that touches files N+1 touches, or changes its interface). Worth building only if <= 10% of the step's tokens.
- M4 Overlap: share of consecutive task pairs where task N+1 touches a file task N touched (from plans' Files lists or commits). Descriptive; high overlap means rebase conflicts.
- M5 agent-world:S9 lanes: for the agent-world:S9 v1 split (8 parts, ~62 tasks), the number of serial waves with parallel lanes vs 8 serial runs, and which lanes are safe (no shared files, no two economy/saboteur parts at once). Descriptive.
Decision rule: recommend building speculation only if M2 and M3 both pass. Parallel lanes are judged separately on M5 plus the risks found.
