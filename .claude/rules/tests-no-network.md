---
paths:
  - "src/**/*.test.ts"
---

# Tests never reach the network

A test whose code path can reach PokeAPI or another live service mocks that
fetcher (e.g. `fetchMoveData`) with a fixture. To check, run the suite with
global `fetch` forced to throw; any test that then fails or slows was
reaching the network.
