# Scrabble WASM Project Spec

## 1. Summary

Build a modern browser-based Scrabble application that runs the Quackle solver engine fully on the user's device by compiling the engine to WebAssembly. The UI should be a normal web application. The engine should run inside a dedicated Web Worker. The project should support modern desktop browsers and modern Android mobile browsers.

## 2. Goals

### Primary goals
- Run move generation, scoring, and analysis locally in the browser.
- Support modern Android browsers in addition to desktop browsers.
- Keep the UI responsive during analysis by using a Worker.
- Preserve behavior parity with a native Quackle-backed reference harness.
- Make the codebase friendly to long-horizon coding agents.

### Secondary goals
- Support saved games and local preferences.
- Allow one or more lexicons to be cached locally.
- Add deeper or simulated analysis later without destabilizing the base app.

## 3. Non-goals
- Porting Quackle's Qt desktop UI into the browser
- Requiring a server-side solver for core gameplay
- Supporting legacy browsers
- Building dictionaries in the browser
- Shipping a threaded-WASM-only implementation

## 4. User-facing requirements

### Functional requirements
- Show a playable Scrabble board and tile rack.
- Accept tile placement through touch and pointer interactions.
- Show legal move suggestions generated locally.
- Show score information for suggested and accepted moves.
- Support blank tiles.
- Allow save/load of the current game locally.
- Allow dictionary selection if multiple lexicons are available.
- Recover cleanly from missing or corrupt local asset caches.

### Platform requirements
- Must run in a web browser.
- Must be usable in a modern Android browser.
- Only modern browsers and modern devices need to be supported.

### Performance requirements
- UI interactions should remain responsive during engine activity.
- Cold startup should be reasonable on a modern Android phone.
- Warm startup with cached assets should be noticeably faster than first-run.
- Move generation for ordinary positions should feel interactive, not batch-like.

## 5. Product assumptions
- The initial release can support a single lexicon.
- The initial release can focus on one-player analysis or assisted play before multiplayer polish.
- Optional threaded analysis is a later enhancement, not a prerequisite.

## 6. High-level architecture
- Web UI: TypeScript + React/Preact/Svelte or equivalent
- Engine: Quackle compiled to WebAssembly via Emscripten
- Runtime: dedicated Web Worker
- Assets: lexicon / GADDAG / strategy files built offline
- Persistence: IndexedDB and/or Emscripten-backed IDBFS
- Testing: native harness, parity tests, worker tests, UI tests, browser E2E

## 7. Deliverables
- Browser-local Scrabble app
- Native characterization harness
- WASM engine bridge and worker protocol
- Lexicon asset pipeline
- Test suite covering native, WASM, worker, UI, and E2E layers
- Repo instructions for coding agents
- Project docs tracking scope, milestones, testing, and legal concerns

## 8. Recommended initial stack

### Frontend
- TypeScript
- React or Preact
- Vite or a similarly lightweight modern bundler
- Zustand, Redux Toolkit, or another small state solution only if needed

### Native / WASM
- CMake
- Emscripten
- A small C/C++ facade around Quackle internals
- JSON serialization limited to the bridge layer only

### Testing
- Vitest or Jest for unit/component-level TS tests
- Playwright for browser E2E
- Native test harness scripts for baseline generation and parity checks

## 9. Browser support target
- Current Chrome desktop
- Current Edge desktop
- Current Firefox desktop
- Current Safari desktop
- Current Chrome for Android
- Samsung Internet only if it comes for free

## 10. Deferred capabilities
- Threaded WASM build
- Multiple lexicons downloadable on demand
- Advanced simulation controls
- Multiplayer sync or online play
- OCR / camera board input
