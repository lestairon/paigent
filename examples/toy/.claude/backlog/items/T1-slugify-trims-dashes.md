---
id: T1
title: "slugify trims leading and trailing dashes"
kind: step
status: planned
order: 1
spec: docs/spec.md
---
## Evidence
- 2026-12-06 — `slugify('  Hello World! ')` returns `-hello-world-`; docs/spec.md says a slug has no dash at the start or the end

## Decisions

## Scope
Done when: `slugify` drops leading and trailing dashes (`slugify('  Hello World! ')` is `hello-world`) and `node --test 'tests/*.test.mjs'` covers it
