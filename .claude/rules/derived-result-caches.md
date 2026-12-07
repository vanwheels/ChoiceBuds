---
paths:
  - "src/renderer/services/**"
  - "src/renderer/hooks/**"
---

# Changes to cached derived results

A change to how a cached result is computed (matching, parsing,
derivation) states what happens to entries cached before it: clear them,
version-stamp them, or file a TODO. Verify it in a fresh profile or
private window, not one holding pre-change entries.
