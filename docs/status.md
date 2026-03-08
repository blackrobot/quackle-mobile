# Status Log

Use this file as the running audit log for agent work.

---

## Template entry

### YYYY-MM-DD HH:MM TZ — Milestone / Task name

**Summary**
- one or two sentences describing the change

**Assumptions**
- assumption 1
- assumption 2

**Files changed**
- path/to/file
- path/to/another-file

**Commands run**
```bash
command one
command two
```

**Results**
- what passed
- what failed
- what is still unclear

**Decisions**
- why a specific approach was chosen

**Next steps**
- next task 1
- next task 2

---

## 2026-03-08 — PR review fixes: types, performance, accessibility, code quality

**Summary**
- Addressed all PR review feedback: typed response payloads, Uint8Array bonus lookup, extracted scoring helpers, board memoization, ARIA/keyboard accessibility, defensive worker validation, persistence error logging, and store decomposition.

**Files changed**
- `packages/shared/src/types.ts` — Added `BonusCode` enum, `ResponsePayloadMap` for typed worker response payloads, `PlayedMove.kind` field for pass tracking
- `packages/shared/src/constants.ts` — Replaced string-keyed `BONUS_MAP` with flat `Uint8Array(225)` lookup table, zero string allocation in hot path
- `packages/shared/src/scrabble.ts` — Extracted `scoreWordTiles()` and `collectWordTiles()` helpers (eliminated duplicated scoring logic), `detectDirection()` now infers direction for single-tile placements using board context, added `arePlacementsAligned()` validation
- `packages/engine-bridge/src/protocol.ts` — `makeRequest()` return type is now `Extract<WorkerRequest, {type: T}>` instead of cast
- `packages/engine-bridge/src/client.ts` — `send()` returns `Promise<ResponsePayloadMap[...]>` instead of `Promise<unknown>`
- `packages/engine-bridge/src/mock-engine.ts` — Fixed broken leave calculation with simple `computeLeave()`, uses `board.size` instead of `BOARD_SIZE`
- `apps/web/src/features/board/Board.tsx` — Memoized `Cell` with `React.memo`, memoized `placementMap` with `useMemo`, moved grid template to CSS
- `apps/web/src/features/rack/BlankPicker.tsx` — Added `role="dialog"`, `aria-modal`, `aria-label`, Escape key and letter key support
- `apps/web/src/features/game/store.ts` — Extracted `applyPlacementsToBoard()`, `replenishRack()`, `buildPlayedMove()`, `candidateToTilePlacements()` pure helpers; `passTurn()` now records pass in move history
- `apps/web/src/lib/storage/persistence.ts` — `safeGet`/`safeSet` now log warnings on errors
- `apps/web/src/workers/solver.worker.ts` — Added `isValidRequest()` validation, defensive payload checks, extracted `respondError()` helper

**Commands run**
```bash
pnpm --filter @quackle/web build  # TypeScript + Vite production build
```

**Results**
- Build passes cleanly (tsc + vite build), 50 modules, ~213KB JS (67KB gzipped)
- All TypeScript compiles without errors

**Decisions**
- Used `Uint8Array` for bonus lookup (O(1) array index vs string hash) — meaningful for scoring hot path
- `detectDirection` now accepts optional `board` param for single-tile inference — backward compatible
- `PlayedMove.kind` discriminant added to distinguish plays from passes in history
- Kept `as CandidateMove[]` cast in client `generateMoves` since full generic response mapping would over-complicate the protocol for this stage

---

## 2026-03-08 — Milestones 3-6: Application shell implementation

**Summary**
- Built the full application shell: monorepo structure, shared types, engine bridge with mock engine, worker protocol, playable React UI with board/rack/analysis/scoring, and persistence layer.

**Assumptions**
- Quackle WASM engine is not yet available — using a mock engine that generates plausible moves from a common-word dictionary for UI development
- React 19 + Vite 6 + Zustand 5 chosen per spec recommendations
- pnpm workspace monorepo following the architecture doc layout
- Standard Scrabble tile distribution and board bonus layout used
- localStorage used for persistence (IndexedDB planned for large asset caching later)

**Files changed**
- `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore` — monorepo root
- `packages/shared/` — types, constants, Scrabble scoring/board logic
- `packages/engine-bridge/` — worker protocol, solver client, mock move generator
- `apps/web/` — Vite + React app with:
  - Game state management (Zustand store)
  - Board component (15x15 grid with bonus squares)
  - Rack component (tile selection)
  - Move list / analysis component
  - Score bar, game controls, blank tile picker
  - Worker (solver.worker.ts) with mock engine
  - Auto-save persistence layer
  - Mobile-first CSS

**Commands run**
```bash
pnpm install
pnpm --filter @quackle/web build  # TypeScript + Vite production build
```

**Results**
- Build passes cleanly (tsc + vite build)
- 50 modules transformed, ~212KB JS bundle (67KB gzipped)
- All TypeScript compiles without errors
- Project structure follows the architecture doc

**Decisions**
- Used mock engine rather than blocking on WASM compilation — allows full UI development and testing now
- Kept the engine bridge API narrow and typed per spec — same interface will work with real WASM engine
- Used CSS (no framework) for styling — simpler, smaller bundle, mobile-first
- Auto-save via localStorage effect in App component rather than middleware — simpler, explicit
- Worker protocol uses request/response correlation with stale-result suppression

**Next steps**
- Milestone 1: Native characterization harness (requires Quackle source + build tools)
- Milestone 2: WASM engine compilation and parity testing
- Swap mock engine for real WASM engine in worker
- Add E2E tests with Playwright
- Add manual Android device testing

---

## Initial project notes

### Scope baseline
- browser-local solver
- modern browsers only
- Android mobile browser support required
- single-threaded WASM first
- threaded WASM later if it is clearly worth the added complexity

### Open questions to resolve early
- exact frontend stack choice
- exact fixture schema for native harness
- lexicon packaging and redistribution plan
- whether simulation output is deterministic enough for exact snapshot parity
