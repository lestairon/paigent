# Key-to-id map for tracks A, B and D

Where the research plan's keys ([research-plan.md](research-plan.md)) landed in this repo's backlog when F7 imported tracks A, B and D. One umbrella per track (F8, F21, F29), one item per row, ids prefixed F.

The backlog wins on any conflict: if this table and an item file disagree, the item file is right and this table is stale. Tracks C and E belong to the research repo (prefix R) and are not mapped here.

The M rows are not all new: M2, M3, M5 and M7 are the existing F2, F3, F4 and F5; M1 and M4 are agent-world's (S91, S92); only M6 is a new item (F22), under the Track B umbrella F21. B5 and D4 are criteria and B6 is a step that depends on a criterion, so they sit top-level, not under their track umbrella.

| Key | Id | Note |
|---|---|---|
| Track A | F8 | Track A: prove the pipeline's thesis; umbrella step; tests [F9] |
| A1 | F9 | The pipeline beats a plain baseline on cost and quality; criterion, top-level; depends [F11] |
| A2 | F10 | Define the baseline protocol; step under F8 |
| A3 | F11 | Run the baseline on at least 5 matched tasks; step under F8; depends [F10] |
| A4 | F12 | Measure "status within the first minute"; step under F8 |
| A5 | F13 | Trial on a second, different repo; step under F8; depends [F22] |
| A6 | F14 | Self-grading audit; step under F8 |
| A7 | F15 | Move /step control flow into code; step under F8 |
| A8 | F16 | Check summary fidelity; step under F8 |
| A9 | F17 | Measure time spent waiting on the owner; step under F8 |
| A10 | F18 | Ablation: no saboteur; step under F8; depends [F11] |
| A11 | F19 | Ablation: no forwarded excerpts; step under F8; depends [F11] |
| A12 | F20 | Upgrade the brief; step under F8; depends [F12, F17] |
| Track B | F21 | Track B: open-source release; umbrella step; tests [F27] |
| M1 | agent-world:S91 | Closed in agent-world; not an item here |
| M2 | F2 | Existing item, unchanged (child of F1) |
| M3 | F3 | Existing item, unchanged (child of F1) |
| M4 | agent-world:S92 | agent-world's step (Run on the pinned framework install); not an item here; F23 (B1) depends on it |
| M5 | F4 | Existing item, unchanged (child of F1) |
| M6 | F22 | Bootstrap the research repo (M6); step under F21; depends [F3, F4] |
| M7 | F5 | Existing item, unchanged (top-level, not under F1) |
| B1 | F23 | Split the core from the Claude Code adapter; step under F21; depends [agent-world:S92] |
| B2 | F24 | Remove project-specific parts; step under F21; depends [F23] |
| B3 | F25 | Toy example repo and a 5-minute quickstart; step under F21; depends [F24] |
| B4 | F26 | Write the README; step under F21; depends [F25] |
| B5 | F27 | A stranger can run the quickstart; criterion, top-level; depends [F26] |
| B6 | F28 | Publish and announce; step, top-level (depends on criterion F27); depends [F27] |
| Track D | F29 | Track D: research write-up; umbrella step; tests [F33] |
| D1 | F30 | Pick a venue; step under F29 |
| D2 | F31 | Draft the report; step under F29; depends [F11, F14, F18, F19] |
| D3 | F32 | Outside review; step under F29; depends [F31] |
| D4 | F33 | The report is public; criterion, top-level; depends [F32, F30] |
