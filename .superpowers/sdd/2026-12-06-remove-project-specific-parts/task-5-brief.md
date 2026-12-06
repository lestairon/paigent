### Task 5: Secrets scan of the history and CLAUDE.md

**Files:**
- Create: `.superpowers/sdd/2026-12-06-remove-project-specific-parts/secrets-scan.md`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: the full git history
- Produces: the scan report the item's Done when cites

- [ ] **Step 1: Probe** `gitleaks version` and `trufflehog --version`. If neither is installed, stop and report BLOCKED naming both; do not substitute a hand regex.
- [ ] **Step 2: Scan** the whole history: `gitleaks git --log-opts=--all --redact --report-path <ledger>/gitleaks.json` (or `trufflehog git file://. --no-update`). Write `secrets-scan.md`: tool and version, command, commit count (`git rev-list --all --count`), finding count, and each finding redacted with file and commit. Any real finding: stop and report BLOCKED for the owner (history rewrite is outside a step).
- [ ] **Step 3: CLAUDE.md.** Replace the two bullets quoted in Context with one: the shipped set names no project-specific term (`shipped-generic.test.mjs`); guarded scope comes from an optional `.claude/rules/guarded-scope.md`.
- [ ] **Step 4:** Run the full check.
- [ ] **Step 5: Commit** `F24: secrets scan of the history; CLAUDE.md for the generic framework`.
