# Testing Plan

## 1. Testing philosophy

This project needs to prove:
1. the Quackle behavior survived the bridge and WASM port
2. browser execution is correct and responsive
3. mobile constraints do not silently break solver behavior

The test plan is layered. Each layer should be independently runnable and should fail with actionable output.

## 2. Test layers at a glance

| Layer | Purpose | Example artifacts |
|---|---|---|
| Native harness tests | Establish known-good baseline | fixture inputs, golden JSON |
| WASM parity tests | Compare WASM outputs to native baseline | fixture diff reports |
| Worker tests | Validate protocol and lifecycle | request/response tests |
| UI/component tests | Validate view logic and interactions | board/rack tests |
| Persistence tests | Validate save/load/cache behavior | IndexedDB integration tests |
| E2E browser tests | Validate real user journeys | Playwright scenarios |
| Performance tests | Guard startup and analysis latency | benchmark scripts |

## 3. Native characterization tests

### Goal
Build a trusted reference baseline before the browser port is considered done.

### Coverage
- fixed board/rack fixture corpus
- legal move generation
- move scoring
- blanks and bingos
- opening move cases
- hooks and cross-check behavior
- repeated runs with fixed seed where applicable

### Required artifacts
- `fixtures/positions/*.json`
- `fixtures/expected/*.json`
- script or command to regenerate expected outputs
- stable JSON schema for outputs

### Success criteria
- native harness passes in CI
- baseline generation is reproducible
- at least dozens of representative positions exist before parity work begins

## 4. WASM engine tests

### Goal
Prove that the single-threaded WASM build matches the native harness for core behavior.

### Coverage
- initialization
- move generation against the same fixture corpus
- scoring legality for hand-authored moves
- lexicon loading behavior
- repeated sequential requests
- reset/reload semantics
- error behavior for missing or corrupt assets

### Assertions
- exact-match for deterministic outputs
- explicit tolerance only where nondeterministic simulation metrics are unavoidable
- structured errors, not silent nulls or generic crashes

### Success criteria
- no unexplained diff in core move generation
- asset failures are visible and structured
- repeated init/use/reset cycles do not corrupt state

## 5. Worker-layer tests

### Goal
Prove the message protocol is reliable and safe under UI usage patterns.

### Coverage
- request/response correlation
- calls before init are rejected properly
- progress events for long analysis
- stale-response suppression
- cancellation or ignore-on-stale behavior
- crash/restart handling if the worker is recreated

### Success criteria
- no orphaned promises
- no stale result overwrites
- worker restart behavior is explicit and recoverable

## 6. UI/component tests

### Goal
Validate gameplay interactions, rendering, and core UX.

### Coverage
- board rendering
- premium square labeling
- rack rendering
- tile placement flows
- blank tile UX
- move list sorting and selection
- score display updates
- narrow-width mobile layout sanity
- desktop keyboard accessibility where supported

### Success criteria
- a core journey of play -> analyze -> accept move -> save passes
- no major layout regressions at mobile widths

## 7. Persistence tests

### Goal
Ensure games, settings, and caches survive reloads correctly.

### Coverage
- save/load current game
- save/load preferences
- malformed saved data recovery
- clear saved game
- clear cached dictionaries
- offline relaunch after first asset load

### Success criteria
- persisted games reopen without UI/engine divergence
- malformed local data fails gracefully
- cache invalidation on manifest change works

## 8. E2E browser tests

### Goal
Exercise the full app in a realistic browser environment.

### Scenarios
- first-run load with default lexicon
- place tiles and request suggestions
- accept a suggested move
- reload and restore saved state
- simulate missing/corrupt cache
- mobile-width smoke test
- optional offline smoke test after initial asset load

### Tooling suggestion
- Playwright for Chromium and mobile emulation
- add one manual run on a real Android device before release

## 9. Performance and memory tests

### Goal
Keep the app usable on modern Android devices.

### Metrics to observe
- cold startup time
- warm startup time
- time to first move list
- analysis latency on representative positions
- memory growth across repeated analyze operations

### Suggested approach
- a small benchmark fixture set
- a repeatable benchmark command
- manual Android checks before release candidates

## 10. Optional threaded-build tests

Only add these after the single-threaded path is healthy.

### Coverage
- runtime selection logic
- fallback when cross-origin isolation is unavailable
- parity against single-threaded results
- meaningful performance improvement on larger analysis tasks

### Success criteria
- threaded path never removes the baseline single-threaded path
- result parity is acceptable
- performance benefit is demonstrated, not assumed

## 11. Example command matrix

Replace these placeholders with real commands once the repo exists.

```bash
# changed-package unit tests
pnpm test --filter @app/web

# native harness baseline
pnpm harness:generate-fixtures
pnpm harness:test

# wasm parity
pnpm wasm:test
pnpm parity:test

# worker integration
pnpm worker:test

# ui and component tests
pnpm ui:test

# e2e
pnpm e2e

# performance smoke
pnpm perf:smoke
```

## 12. Failure reporting expectations
Every test layer should:
- emit clear failure messages
- identify the failing fixture or scenario
- point to the relevant expected/actual output location when diffs exist
- avoid flaky timing-based assertions where a stronger semantic assertion is possible
