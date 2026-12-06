# Task 1 review (F3-D1)

Diff checked against Task 1 and Review Focus: `locked` = old lock files ∩ oldFiles ∩ allowed; the CLI computes oldFiles = frameworkFiles(source, oldLock.commit) in the sync branch only, so init is unchanged. Lib test covers: unshipped entry not deleted, shipped dropped file deleted, unshipped entry present in files is a conflict not a write, missing oldFiles means no deletes. CLI test covers a hand-appended lock entry surviving sync while a really dropped file (b.mjs) is still deleted.

Note check (task-2-prep.md): all three lines match the commit.

Findings: none.

pinned_values_unplanned: none
full check: EXIT=0 (backlog-check, validate-plan, node --test: 1879 pass, 0 fail; run by reviewer)
amend: none
range: f3b3aff54de567894d97153ec524999666aa0b47..f9f8b1c62cd1659a093f46ad3b4c6aa4cd54dfa6
verdict: approved
fault: —
why: owned set restricted to files the old commit shipped as ruled; tests cover delete, overwrite and init paths; full check passes

## Summary
did: planInstall takes oldFiles (the framework set at oldLock.commit; missing means empty) and owns only lock entries in oldFiles and allowed; the sync CLI computes oldFiles with frameworkFiles(source, oldLock.commit), so a hand-appended lock entry is never deleted or overwritten
found: the existing lib test 'sync overwrites locked files...' passed no oldFiles and now had to pass oldLock.files as oldFiles to keep its meaning
differs: none
open: none
safe: no pinned values changed; init path unchanged (oldFiles only feeds the locked set, which init never uses)
