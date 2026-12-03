---
paths:
  - "src/renderer/services/**"
  - "src/renderer/config/**"
  - "src/renderer/utils/**"
---

# Name translation tables

A name translation (Showdown/calc name to PokeAPI slug, sheet text to
species, etc.) has one table that every consumer reads. Before adding a
mapping, grep for another table or roster workaround covering the same
names, and fold it in rather than adding a second.
