# Task 1 report (F3-D1)

Commit f9f8b1c. Tests added: lib 'sync ignores lock entries the old commit did not ship (F3-D1)' (unshipped lock entry not deleted, shipped dropped file deleted, unshipped lock entry in files is a conflict not a write, no oldFiles means no deletes); CLI 'sync keeps a project file hand-appended to the lock (F3-D1)'. Both failed before the change (exit 1), pass after. Full check: task-1-check-1.log EXIT=0, 1879 pass, record task-1-check-1.json.

## Summary
did: planInstall takes oldFiles (the framework set at oldLock.commit; missing means empty) and owns only lock entries in oldFiles and allowed; the sync CLI computes oldFiles with frameworkFiles(source, oldLock.commit), so a hand-appended lock entry is never deleted or overwritten
found: the existing lib test 'sync overwrites locked files...' passed no oldFiles and now had to pass oldLock.files as oldFiles to keep its meaning
differs: none
open: none
safe: no pinned values changed; init path unchanged (oldFiles only feeds the locked set, which init never uses)
