# Architecture

## 1. Upstream context

This project uses Quackle as the underlying engine source, but not as the end-user UI.

Important repo facts:
- `libquackle` is the core engine.
- `quacker` is the Qt desktop UI and should not be ported.
- `quackleio` may contain useful logic but can also bring Qt-adjacent concerns; include only what is strictly needed.
- Upstream tooling already exists for building lexicon-related data.

The implementation should minimize its dependency surface and isolate all browser-specific adaptation in a dedicated bridge layer.

## 2. Chosen architecture

### Overview
```text
Main Thread (Web App)
  ├─ App shell
  ├─ Board / rack / move list UI
  ├─ Persistence orchestration
  └─ Worker client

Dedicated Worker
  ├─ Load wasm module
  ├─ Load and verify lexicon assets
  ├─ Hold engine instance
  ├─ Execute move generation / scoring / analysis
  └─ Return structured results
```

### Why this split
- Keeps the UI responsive
- Avoids trying to compile a desktop GUI stack for the browser
- Keeps browser complexity out of engine code
- Makes it easier to characterize and test engine behavior independently

## 3. Repository layout

Suggested layout:

```text
scrabble-wasm/
  AGENTS.md
  CLAUDE.md
  package.json
  pnpm-workspace.yaml
  turbo.json

  apps/
    web/
      src/
        app/
        components/
        features/
          board/
          rack/
          game/
          analysis/
        lib/
          storage/
          worker-client/
          telemetry/
        workers/
          solver.worker.ts
      public/
      tests/
        component/
        e2e/

  packages/
    engine-bridge/
      src/
        protocol.ts
        client.ts
        types.ts

    engine-wasm/
      vendor/
        quackle/
      src/
        facade.cpp
        facade.h
        adapters/
      dist/

    lexicon-tools/
      scripts/
      manifests/

    shared/
      src/

  docs/
    spec.md
    architecture.md
    testing-plan.md
    milestones.md
    status.md
    legal.md
```

## 4. Native characterization harness

Before the web app is considered trustworthy, create a small native harness that uses the same facade intended for the WASM build.

### Why it matters
- establishes expected behavior
- allows golden fixture outputs to be checked in
- makes parity testing against WASM straightforward
- helps catch regressions when changing the bridge layer

### Recommended CLI shape
```bash
quackle-harness \
  --lexicon NWL23 \
  --board fixtures/board-001.json \
  --rack ADEIRST \
  --generate-moves 20 \
  > fixtures/expected/board-001.moves.json
```

## 5. Engine bridge design

### Principles
- expose the smallest possible surface
- return stable, JSON-friendly data structures
- do not expose large native object graphs directly to JavaScript
- keep error handling explicit

### Suggested API surface
```ts
type InitOptions = {
  lexiconId: string
  strategyId?: string
  randomSeed?: number
}

type BoardCell = {
  row: number
  col: number
  letter: string | null
  isBlank?: boolean
}

type BoardState = {
  cells: BoardCell[]
  playerScores: [number, number]
  turn: 0 | 1
  tilesRemaining?: number
}

type CandidateMove = {
  id: string
  word: string
  row: number
  col: number
  direction: "across" | "down"
  score: number
  equity?: number
  leave?: string
  tilesUsed: string[]
}

interface SolverWorkerApi {
  init(options: InitOptions): Promise<void>
  setPosition(board: BoardState, rack: string): Promise<void>
  generateMoves(req: { board: BoardState; rack: string; limit: number }): Promise<CandidateMove[]>
  analyze(req: {
    board: BoardState
    rack: string
    limit: number
    simulate?: boolean
    timeBudgetMs?: number
  }): Promise<CandidateMove[]>
  applyMove(moveId: string): Promise<BoardState>
  serializeGame(): Promise<string>
  loadSerializedGame(payload: string): Promise<void>
}
```

## 6. Worker protocol

### Requirements
- request/response IDs for correlation
- explicit initialization state
- structured errors
- progress messages for long operations
- stale-result suppression

### Suggested message schema
```ts
type WorkerRequest =
  | { id: string; type: "init"; payload: InitOptions }
  | { id: string; type: "generateMoves"; payload: { board: BoardState; rack: string; limit: number } }
  | { id: string; type: "analyze"; payload: { board: BoardState; rack: string; limit: number; simulate?: boolean; timeBudgetMs?: number } }
  | { id: string; type: "applyMove"; payload: { moveId: string } }
  | { id: string; type: "serializeGame"; payload: {} }

type WorkerResponse =
  | { id: string; ok: true; type: "result"; payload: unknown }
  | { id: string; ok: true; type: "progress"; payload: { phase: string; percent?: number } }
  | { id: string; ok: false; type: "error"; error: { code: string; message: string; details?: unknown } }
```

## 7. WASM strategy

### Phase 1
Single-threaded WASM:
- easiest deployment
- no SharedArrayBuffer requirement
- no cross-origin isolation requirement
- best starting point for mobile viability

### Phase 2
Optional threaded WASM:
- separate build target
- enabled only when runtime checks allow it
- never the only engine path
- only worth adding after parity and UX are already good

## 8. Asset strategy

### Principles
- build lexicon assets offline
- package one default lexicon first
- cache assets locally with a versioned manifest
- validate checksums
- handle corrupt cache entries visibly

### Manifest sketch
```json
{
  "version": 1,
  "defaultLexicon": "NWL23",
  "lexicons": [
    {
      "id": "NWL23",
      "files": [
        { "path": "/lexicons/NWL23/main.gaddag", "sha256": "..." },
        { "path": "/lexicons/NWL23/main.dawg", "sha256": "..." },
        { "path": "/lexicons/NWL23/strategy.dat", "sha256": "..." }
      ]
    }
  ]
}
```

## 9. Persistence model
Separate:
- authoritative game state
- transient UI state
- engine analysis state
- persisted user settings
- cached asset state

Do not let transient UI placement directly overwrite the authoritative accepted board state.

## 10. UI architecture notes

### Screens
- Play screen
- Analysis screen
- Settings / lexicon screen
- Saved games screen

### Interaction design
- mobile-first
- large touch targets
- drag tiles and tap-to-place supported
- clear UX for blanks
- visible progress during analysis

## 11. Error-handling expectations
- visible engine load failures
- visible asset corruption / missing asset messages
- structured error codes from worker and engine layers
- safe fallback to single-threaded build if threaded mode is ever added and unavailable

## 12. Suggested implementation order
1. native harness
2. stable bridge facade
3. single-threaded WASM build
4. worker protocol and integration
5. minimal playable UI
6. persistence and caching
7. performance polish
8. optional threaded mode
