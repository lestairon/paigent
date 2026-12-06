---
paths:
  - ".claude/settings.json"
---
# Guarded scope

The hook wiring is the only guarded path in this toy: a step that edits `.claude/settings.json` gets the saboteur and runs alone. Nothing else is guarded.
