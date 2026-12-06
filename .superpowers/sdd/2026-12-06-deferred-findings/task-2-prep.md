as of f9f8b1c
- planInstall — .claude/tools/lib/install.mjs — signature ({ mode, target, files, contents, oldLock, oldFiles, force }), returns { writes, deletes: deletes.sort(), conflicts }
- main sync branch — .claude/tools/install.mjs — oldFiles = frameworkFiles(source, oldLock.commit); planInstall call passes oldFiles; conflicts check precedes first mkdirSync
- F3-D1 tests — .claude/tools/tests/install-lib.test.mjs, install-cli.test.mjs — appended as last test in each file
