---
paths:
  - "docs/superpowers/specs/**"
---

A spec's rules are the clauses its work must hold. The owner approves them with the spec. This file is for the spec author (spec §6).

- Put a rules block at the end of the work section it covers: one block per numbered section, and no block above the first numbered heading.
- The heading is `#### Rules`, level 4, so the split validator never reads it as a coverage unit.
- Give the spec a `**Stages:**` line, on its own line in the header before the first `## ` heading: stage names in order, separated by commas. The usual header is one long line joined by ` · `, so put `**Stages:**` on a new line.
- The first line of a block is `Group: <summary>`, the text shown when the group is collapsed.
- A rule header is `- **R<n> <name>** · stage: <stage> · [owner]`. The name is two to five words. The stage is a listed stage or `always`. The provenance is `[owner]`, `[call]` or `[builder]`.
- Under the header, indented two spaces, come the clauses `When`, `Must`, `Never` and `Unless`, each as `- Must: <text> (<source>)`. A rule has at least one `Must` or `Never`.
- Every clause ends with its source in parentheses: `§8.7`, `owner 2026-11-24` or `study: <name>`; several are separated by `;`.
- Every clause names its set: "every ancestor whose children are all closed", not "the parent" (§6.2).
- `Says` is the spec's own sentence, quoted exactly: `- Says: "<sentence>"`. The same sentence must stand in the spec's prose outside the block. Line wrapping does not matter; markup does, so quote the words without emphasis, links or backticks.
- Ids are `R<n>`: one append-only sequence per spec, with no gaps.
- A rule that no longer holds is retired in the form below, never deleted and never renumbered. A retired rule keeps its id and is not quoted.
- Run `node .claude/tools/validate-plan.mjs --rules <spec>` before asking for approval. It exits 0 with no output when the rules are well formed.
- The owner approves the rules with the spec, and only the owner changes one.

~~~markdown
# Lane design

**Status:** draft
**Stages:** plan, run, merge

## 1. Lanes

At most one lane at a time touches economy or saboteur scope. A lane never merges a tree that was not checked on top of the current main.

### 1.1 Merging

Two lanes once ran at once with no limit. That was dropped.

#### Rules
Group: one economy lane at a time, and main gets only checked trees.

- **R1 One economy lane** · stage: run · [owner]
  - When: two child steps of one umbrella are in flight (§1)
  - Never: both touch economy or saboteur scope (owner 2026-11-24)
  - Says: "At most one lane at a time touches economy or saboteur scope."
- **R2 Checked before merge** · stage: merge · [call]
  - When: a lane merges and main has moved since the lane was cut (§1)
  - Must: pass the full check on the lane merged with the current main (§1; study: lane-merge)
  - Unless: main has not moved since the cut (§1)
  - Says: "A lane never merges a tree that was not checked on top of the current main."
- ~~**R3 Unlimited lanes** · stage: run · [call]~~ · retired 2026-11-26: dropped by R1
~~~
