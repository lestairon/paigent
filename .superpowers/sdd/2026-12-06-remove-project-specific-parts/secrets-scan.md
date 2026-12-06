# Secrets scan of the history (F24 task 5)

Result: 40 findings, all false positives. No secret found.

- Tool: gitleaks v8.30.1, run through docker (owner-approved for this one image).
- Image: `zricethezav/gitleaks:latest`, digest `sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f`.
- Command (the main repo mounted read-only, the ledger mounted for the report; `safe.directory` set through env because the container user differs from the repo owner):

```text
docker run --rm -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e 'GIT_CONFIG_VALUE_0=*' \
  -v /home/lestairon/projects/agent-pipeline:/repo:ro -v <ledger>:/out \
  zricethezav/gitleaks:latest git /repo --log-opts=--all --redact --report-format json --report-path /out/gitleaks.json
```

- Commits: `git rev-list --all --count` = 443. gitleaks scanned 392 commits (10.64 MB). The 51 not scanned are the merge commits (`git rev-list --all --merges --count` = 51); a merge carries no diff of its own, and every commit it brings in is scanned.
- Findings: 40, all rule `generic-api-key`. Report: `gitleaks.json` in the ledger directory, values redacted by `--redact`; it is not committed because it carries author emails.

## Findings

Every finding is line 2 (`"key"`) or line 3 (`"startKey"`) of a `task-<N>-check-<k>.json` check record under `.superpowers/sdd/<plan>/`, 20 files in 7 commits. Each value was read back from its commit and is a 64-character lowercase hex string (not printed here). `check-record.mjs` makes these as `sha256` over the sorted `<mode> <blob sha> <path>` lines of the tree (`.claude/tools/lib/check-record.mjs:14,24-30`): a content digest, not a credential. `key` and `startKey` hold the same digest on the lines flagged.

| commit | plan ledger | files (check records) |
|---|---|---|
| 2f1bac1d | 2026-12-06-remove-project-specific-parts | task-1-check-1, task-2-check-1 |
| e702f36c | 2026-12-06-core-adapter-split | task-1-check-1, task-2-check-1 |
| f190216d | 2026-12-06-study-references | task-1-check-1, task-1-check-2, task-2-check-1, task-3-check-1, task-3-check-2, task-4-check-1, task-4-check-2 |
| 77183bbf | 2026-12-06-import-tracks-abd | task-1-check-1, task-2-check-1 |
| bd0f731c | 2026-12-06-deferred-findings | task-1-check-1, task-2-check-1, task-3-check-1 |
| 66784afe | 2026-12-06-cross-repo-refs | task-1-check-1, task-2-check-2 |
| c8fb1470 | 2026-12-06-core-tests-standalone | task-3-check-1, task-4-check-1 |

Two lines per file, so 20 files give 40 findings. No finding names another file or rule.

## Scope

Committed history of every ref in the main repository, including this step's branch up to its last commit. Not scanned: the working tree and untracked files (`.claude/.cache/`, `.worktrees/`), and this commit.
