### Task 1: Create the research repo and install the framework

**Files:**
- Create: `/home/lestairon/projects/research/` (git repo), `/home/lestairon/projects/research/.claude/` (by `init`), `/home/lestairon/projects/research/.claude/framework.lock.json` (by `init`), `/home/lestairon/projects/research/.claude/backlog.md`, `/home/lestairon/projects/research/docs/research-plan.md` (copy of agent-pipeline's), `/home/lestairon/projects/research/CLAUDE.md`
- Test: `node .claude/tools/backlog-check.mjs --check` in `/home/lestairon/projects/research`

**Interfaces:**
- Consumes: agent-pipeline `main`, `.claude/tools/install.mjs`
- Produces: a git repo with the pinned framework and an empty backlog index for Task 2

- [ ] **Step 1: Stop if `/home/lestairon/projects/research` exists.** Otherwise `mkdir /home/lestairon/projects/research && git -C /home/lestairon/projects/research init`.
- [ ] **Step 2: Install.** `node /home/lestairon/projects/agent-pipeline/.claude/tools/install.mjs init /home/lestairon/projects/research --source /home/lestairon/projects/agent-pipeline --ref main`; exit 0; keep the printed hook lines for the report.
- [ ] **Step 3: Add the base files.** Copy agent-pipeline's `docs/research-plan.md` unchanged; write `.claude/backlog.md` as `# Backlog`, a blank line, then the index begin and end marker lines copied from agent-pipeline's `.claude/backlog.md` with nothing between them; write a short CLAUDE.md: what the repo holds (tracks C and E, prefix R), the check command, that the framework is installed from agent-pipeline by `install.mjs` (sync with `node .claude/tools/install.mjs sync .`), hooks not wired yet, no remote, and that the backlog wins over docs/research-plan.md.
- [ ] **Step 4: Run the check.** `node .claude/tools/backlog-check.mjs --check`; record output and exit code (no items yet).
- [ ] **Step 5: Commit** in `/home/lestairon/projects/research`: `git add -A && git commit -m "Bootstrap: framework installed from agent-pipeline main; spec copy; empty backlog"` with the attribution trailer.

