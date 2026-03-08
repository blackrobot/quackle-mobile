# AGENTS.md

## Objective
Build a browser-local Scrabble web application whose solver engine runs fully on the user's device by compiling Quackle's engine to WebAssembly and hosting it inside a Web Worker.

## Product constraints
- Solver must run locally in the browser.
- Must work in modern desktop browsers and modern Android browsers.
- Initial engine target is single-threaded WASM in a dedicated Worker.
- Threaded WASM is optional later and must never become the only runtime path.
- Do not port the Qt desktop UI to the web.
- Do not add a server-side solver for core gameplay or analysis.
- Build lexicon assets offline, not in the browser.
- Keep the browser-facing native API narrow, stable, typed, and well documented.

## Architectural guardrails
- Treat upstream Quackle as an engine dependency, not as an end-user UI framework.
- Reuse or adapt only the minimum native code needed for move generation, scoring, lexicon lookup, and simulation.
- Prefer a thin C/C++ facade over exposing a large native object graph to JavaScript.
- Run the WASM module inside a dedicated Web Worker to keep the UI responsive.
- Preserve a native characterization harness so WASM behavior can be compared against known-good outputs.
- Start with one default lexicon and add more later through versioned asset manifests.

## Required reading order
Read these files before making code changes:
1. `docs/spec.md`
2. `docs/architecture.md`
3. `docs/testing-plan.md`
4. `docs/milestones.md`
5. `docs/legal.md`
6. `docs/status.md`

## Workflow
- Work one milestone at a time unless the user explicitly requests otherwise.
- Before coding, restate the acceptance criteria of the current milestone in your own words.
- Log assumptions, decisions, commands run, and results in `docs/status.md`.
- Prefer small, verifiable changes over broad rewrites.
- Keep native and WASM interfaces aligned.
- Avoid silently changing fixture baselines; explain why in `docs/status.md`.
- When blocked, document the blocker, attempted approaches, and next-best path rather than stalling.

## Verification policy
Run the smallest relevant checks first, then expand:
1. unit tests for the directly changed package
2. native harness tests
3. native-vs-WASM parity tests
4. worker integration tests
5. UI/component tests
6. end-to-end browser tests

## Done criteria
A task is not complete until:
- relevant tests pass
- failure cases are handled visibly and predictably
- docs are updated if behavior, commands, or decisions changed
- `docs/status.md` records what was done and what remains

## Anti-goals
- no Qt-in-browser port
- no hidden server round-trips for move generation
- no unbounded preload of large assets on first page load
- no threaded-WASM-only implementation
