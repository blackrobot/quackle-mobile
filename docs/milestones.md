# Milestones

## Milestone 1 — Native characterization baseline

### Objective
Create a small native harness around the planned bridge/facade and generate a first corpus of fixture-based expected outputs.

### Tasks
- inspect upstream engine dependencies and identify a minimal usable subset
- design the facade's stable output schema
- implement a native harness CLI
- create the initial board/rack fixture corpus
- generate golden outputs
- add harness tests and docs

### Acceptance criteria
- harness runs locally and in CI
- fixture outputs are committed
- output schema is documented
- there is a reproducible command to regenerate expected outputs

### Validation ideas
- compare reruns of the fixture generator
- ensure edge cases like blanks and bingos are included
- ensure failures identify the exact fixture

---

## Milestone 2 — Single-threaded WASM engine parity

### Objective
Compile the bridge to single-threaded WASM and prove parity with the native baseline.

### Tasks
- wire an Emscripten build
- export only the narrow bridge API
- create a minimal JavaScript/TypeScript wrapper
- create a smoke page or script to initialize the engine
- run the same fixture corpus through WASM
- add parity tests

### Acceptance criteria
- WASM module initializes in a browser-like runtime
- fixture-based move generation matches native outputs for core cases
- engine failures surface structured errors

### Validation ideas
- native-vs-WASM snapshot diffs
- repeated initialization/use cycles
- corrupt asset simulation

---

## Milestone 3 — Worker integration

### Objective
Move the engine runtime behind a dedicated Web Worker with a stable protocol.

### Tasks
- define request/response schemas
- implement worker lifecycle and init sequencing
- implement client wrapper with request correlation
- handle progress events, stale results, and error propagation
- add worker integration tests

### Acceptance criteria
- UI-facing code can call a clean async API
- calls before init are rejected predictably
- stale results cannot overwrite newer UI state

### Validation ideas
- fake-worker client tests
- real-worker integration tests
- worker restart scenario

---

## Milestone 4 — Minimal playable UI

### Objective
Ship the first truly playable browser app using the worker-backed WASM engine.

### Tasks
- implement board rendering
- implement rack rendering
- implement tile placement UX
- show move suggestions
- accept a move into game state
- show score updates
- support blank tiles
- add a simple settings panel

### Acceptance criteria
- a user can load the app, place tiles, request suggestions, and accept a move
- the UI works at narrow mobile widths
- engine work does not freeze the UI

### Validation ideas
- component tests for board/rack
- E2E test for the play-analyze-accept flow
- manual Android smoke test

---

## Milestone 5 — Asset pipeline and local caching

### Objective
Support versioned lexicon assets with verification and local caching.

### Tasks
- create the asset manifest
- add checksum verification
- implement first-run fetch or preload strategy
- cache assets locally
- recover from corrupt or outdated cache entries
- add clear-cache behavior

### Acceptance criteria
- warm-start is faster than cold-start
- manifest updates invalidate old caches correctly
- corrupt cache behavior is visible and recoverable

### Validation ideas
- asset verifier CLI
- cache corruption simulation
- offline reopen after successful first-run

---

## Milestone 6 — Persistence and polish

### Objective
Make the app durable and pleasant enough for repeated use.

### Tasks
- save/load games
- save/load settings
- improve analysis loading UX
- improve error messages
- tighten mobile layout
- add benchmark scripts

### Acceptance criteria
- a saved game can be restored after reload
- malformed saved data is handled cleanly
- startup and analysis UX are understandable

### Validation ideas
- persistence integration tests
- mobile layout tests
- benchmark smoke checks

---

## Milestone 7 — Optional threaded WASM

### Objective
Add a separate threaded WASM build as an enhancement for richer analysis.

### Tasks
- create a second Emscripten target
- add runtime build selection
- configure hosting headers for cross-origin isolation
- benchmark against the single-threaded build
- ensure reliable fallback

### Acceptance criteria
- threaded mode is optional
- single-threaded fallback always works
- the threaded build shows a real benefit on suitable devices

### Validation ideas
- runtime feature detection tests
- parity tests against single-threaded results
- preview deployment header checks
