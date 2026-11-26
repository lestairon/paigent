# Lanes Design

**Date:** 2026-11-25 · **Status:** draft
**Stages:** plan, run, merge

## 1. Intent

The work runs in lanes. Nothing here is a rule.

## 2. Lanes

### 2.1 One lane

Two lanes may run together. At most one lane at a time touches
economy or saboteur scope. A lane never merges a tree that was not
checked on top of the current main.

#### Rules
Group: one economy lane, and main gets only checked trees.

- **R1 One economy lane** · stage: run · [call]
  - When: two child steps run at once (§2.1)
  - Never: both touch economy or saboteur scope (owner 2026-11-24)
  - Says: "At most one lane at a time touches economy or saboteur scope."
- **R2 Checked before merge** · stage: merge · [owner]
  - Must: merge main into the lane and pass the full check (§2.1)
  - Unless: main has not moved since the cut (study: lanes; §2.1)
  - Says: "A lane never merges a tree that was not checked on top of the current main."

### 2.2 Retired

An older rule held lanes to one at a time.

#### Rules
Group: rules no longer held.

- ~~**R3 One lane only** · stage: run · [call]~~ · retired 2026-12-01: two lanes proved safe
  - Must: run one lane at a time (§2.2)
  - Says: "Only one lane runs."

## 3. Example

An example, which is not a block:

~~~markdown
**Stages:** fake, stages

#### Rules
Group: fenced.

- **R9 Fenced rule here** · stage: fake · [call]
  - Must: be ignored (§9)
  - Says: "Ignored."
~~~
