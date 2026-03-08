import { create } from "zustand";
import type {
  GameState,
  TilePlacement,
  CandidateMove,
  BoardState,
  Direction,
} from "@quackle/shared";
import {
  BOARD_SIZE,
  RACK_SIZE,
  createEmptyBoard,
  createTileBag,
  drawTiles,
  scoreWord,
  detectDirection,
  getFormedWord,
  getCell,
} from "@quackle/shared";

type UIState = {
  placements: TilePlacement[];
  selectedRackIndex: number | null;
  candidates: CandidateMove[];
  isAnalyzing: boolean;
  blankPickerOpen: boolean;
  pendingBlankRackIndex: number | null;
  pendingBlankRow: number | null;
  pendingBlankCol: number | null;
  message: string | null;
};

type GameStore = {
  game: GameState;
  ui: UIState;

  // Game lifecycle
  startGame: () => void;

  // Tile placement
  selectRackTile: (index: number) => void;
  placeTile: (row: number, col: number) => void;
  removePlacement: (row: number, col: number) => void;
  clearPlacements: () => void;

  // Blank tile
  confirmBlank: (letter: string) => void;
  cancelBlank: () => void;

  // Move actions
  submitMove: () => void;
  passTurn: () => void;
  applyCandidate: (move: CandidateMove) => void;

  // Analysis
  requestAnalysis: () => void;
  setCandidates: (moves: CandidateMove[]) => void;
  setAnalyzing: (v: boolean) => void;
  setMessage: (msg: string | null) => void;

  // Persistence
  loadGame: (state: GameState) => void;
};

function initialGame(): GameState {
  return {
    board: { cells: createEmptyBoard(), size: BOARD_SIZE },
    players: [
      { name: "Player 1", score: 0, rack: [] },
      { name: "Player 2", score: 0, rack: [] },
    ],
    currentPlayer: 0,
    tileBag: [],
    moveHistory: [],
    phase: "not-started",
    turnNumber: 0,
  };
}

function initialUI(): UIState {
  return {
    placements: [],
    selectedRackIndex: null,
    candidates: [],
    isAnalyzing: false,
    blankPickerOpen: false,
    pendingBlankRackIndex: null,
    pendingBlankRow: null,
    pendingBlankCol: null,
    message: null,
  };
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: initialGame(),
  ui: initialUI(),

  startGame: () => {
    const bag = createTileBag();
    const draw1 = drawTiles(bag, RACK_SIZE);
    const draw2 = drawTiles(draw1.remaining, RACK_SIZE);

    set({
      game: {
        board: { cells: createEmptyBoard(), size: BOARD_SIZE },
        players: [
          { name: "Player 1", score: 0, rack: draw1.drawn },
          { name: "Player 2", score: 0, rack: draw2.drawn },
        ],
        currentPlayer: 0,
        tileBag: draw2.remaining,
        moveHistory: [],
        phase: "playing",
        turnNumber: 1,
      },
      ui: initialUI(),
    });
  },

  selectRackTile: (index: number) => {
    const { ui, game } = get();
    const rack = game.players[game.currentPlayer].rack;
    if (index < 0 || index >= rack.length) return;

    // If already selected, deselect
    if (ui.selectedRackIndex === index) {
      set({ ui: { ...ui, selectedRackIndex: null } });
      return;
    }

    // Check if this tile is already placed
    const alreadyPlaced = ui.placements.some((p) => p.fromRackIndex === index);
    if (alreadyPlaced) return;

    set({ ui: { ...ui, selectedRackIndex: index } });
  },

  placeTile: (row: number, col: number) => {
    const { ui, game } = get();
    if (ui.selectedRackIndex === null) return;

    const board = game.board;
    const existing = getCell(board, row, col);
    if (existing?.letter) return; // Square occupied

    // Check if there's already a placement here
    const alreadyPlaced = ui.placements.some((p) => p.row === row && p.col === col);
    if (alreadyPlaced) return;

    const rack = game.players[game.currentPlayer].rack;
    const tile = rack[ui.selectedRackIndex];

    // Handle blank tile — open picker
    if (tile === "?") {
      set({
        ui: {
          ...ui,
          blankPickerOpen: true,
          pendingBlankRackIndex: ui.selectedRackIndex,
          pendingBlankRow: row,
          pendingBlankCol: col,
        },
      });
      return;
    }

    const placement: TilePlacement = {
      row,
      col,
      letter: tile,
      isBlank: false,
      fromRackIndex: ui.selectedRackIndex,
    };

    set({
      ui: {
        ...ui,
        placements: [...ui.placements, placement],
        selectedRackIndex: null,
      },
    });
  },

  removePlacement: (row: number, col: number) => {
    const { ui } = get();
    set({
      ui: {
        ...ui,
        placements: ui.placements.filter((p) => !(p.row === row && p.col === col)),
      },
    });
  },

  clearPlacements: () => {
    set({ ui: { ...get().ui, placements: [], selectedRackIndex: null, candidates: [] } });
  },

  confirmBlank: (letter: string) => {
    const { ui } = get();
    if (ui.pendingBlankRackIndex === null || ui.pendingBlankRow === null || ui.pendingBlankCol === null) return;

    const placement: TilePlacement = {
      row: ui.pendingBlankRow,
      col: ui.pendingBlankCol,
      letter: letter.toUpperCase(),
      isBlank: true,
      fromRackIndex: ui.pendingBlankRackIndex,
    };

    set({
      ui: {
        ...ui,
        placements: [...ui.placements, placement],
        selectedRackIndex: null,
        blankPickerOpen: false,
        pendingBlankRackIndex: null,
        pendingBlankRow: null,
        pendingBlankCol: null,
      },
    });
  },

  cancelBlank: () => {
    set({
      ui: {
        ...get().ui,
        blankPickerOpen: false,
        pendingBlankRackIndex: null,
        pendingBlankRow: null,
        pendingBlankCol: null,
      },
    });
  },

  submitMove: () => {
    const { game, ui } = get();
    if (ui.placements.length === 0) return;

    const direction = ui.placements.length === 1
      ? "across" as Direction
      : detectDirection(ui.placements);
    if (!direction && ui.placements.length > 1) {
      set({ ui: { ...ui, message: "Tiles must be in a straight line" } });
      return;
    }

    const dir = direction ?? "across";
    const word = getFormedWord(game.board, ui.placements, dir);
    const score = scoreWord(game.board, ui.placements, dir);

    // Apply placements to the board
    const newCells = [...game.board.cells];
    for (const p of ui.placements) {
      const idx = p.row * game.board.size + p.col;
      newCells[idx] = { row: p.row, col: p.col, letter: p.letter, isBlank: p.isBlank };
    }

    // Replenish rack
    const player = game.players[game.currentPlayer];
    const newRack = player.rack.filter(
      (_, i) => !ui.placements.some((p) => p.fromRackIndex === i),
    );
    const tilesNeeded = RACK_SIZE - newRack.length;
    const { drawn, remaining } = drawTiles(game.tileBag, tilesNeeded);
    newRack.push(...drawn);

    const newPlayers = [...game.players] as [typeof player, typeof player];
    newPlayers[game.currentPlayer] = {
      ...player,
      score: player.score + score,
      rack: newRack,
    };

    const sorted = [...ui.placements].sort((a, b) =>
      dir === "across" ? a.col - b.col : a.row - b.row,
    );

    const move = {
      word,
      row: sorted[0].row,
      col: sorted[0].col,
      direction: dir,
      score,
      player: game.currentPlayer,
      tilesUsed: ui.placements.map((p) => p.isBlank ? "?" : p.letter),
      turnNumber: game.turnNumber,
    };

    // Check for game over
    const nextPlayer = game.currentPlayer === 0 ? 1 : 0;
    const isGameOver = remaining.length === 0 && newRack.length === 0;

    set({
      game: {
        ...game,
        board: { ...game.board, cells: newCells },
        players: newPlayers,
        currentPlayer: isGameOver ? game.currentPlayer : (nextPlayer as 0 | 1),
        tileBag: remaining,
        moveHistory: [...game.moveHistory, move],
        phase: isGameOver ? "game-over" : "playing",
        turnNumber: game.turnNumber + 1,
      },
      ui: initialUI(),
    });
  },

  passTurn: () => {
    const { game } = get();
    set({
      game: {
        ...game,
        currentPlayer: game.currentPlayer === 0 ? 1 : 0,
        turnNumber: game.turnNumber + 1,
      },
      ui: initialUI(),
    });
  },

  applyCandidate: (move: CandidateMove) => {
    const { game } = get();
    // Convert candidate to placements, then submit
    const placements: TilePlacement[] = [];
    const rack = [...game.players[game.currentPlayer].rack];
    const usedIndices = new Set<number>();

    for (let i = 0; i < move.word.length; i++) {
      const r = move.direction === "down" ? move.row + i : move.row;
      const c = move.direction === "across" ? move.col + i : move.col;
      const existing = getCell(game.board, r, c);
      if (existing?.letter) continue; // Skip existing tiles

      const letter = move.word[i];
      const tileUsed = move.tilesUsed[placements.length] ?? letter;
      const isBlank = tileUsed === "?";

      // Find rack index
      const lookFor = isBlank ? "?" : letter;
      let rackIdx = -1;
      for (let j = 0; j < rack.length; j++) {
        if (!usedIndices.has(j) && rack[j] === lookFor) {
          rackIdx = j;
          break;
        }
      }
      if (rackIdx === -1) continue;
      usedIndices.add(rackIdx);

      placements.push({
        row: r,
        col: c,
        letter,
        isBlank,
        fromRackIndex: rackIdx,
      });
    }

    // Set placements and submit
    set({ ui: { ...get().ui, placements } });
    get().submitMove();
  },

  requestAnalysis: () => {
    // Handled by the component that dispatches to the worker
    set({ ui: { ...get().ui, isAnalyzing: true, candidates: [] } });
  },

  setCandidates: (moves: CandidateMove[]) => {
    set({ ui: { ...get().ui, candidates: moves, isAnalyzing: false } });
  },

  setAnalyzing: (v: boolean) => {
    set({ ui: { ...get().ui, isAnalyzing: v } });
  },

  setMessage: (msg: string | null) => {
    set({ ui: { ...get().ui, message: msg } });
  },

  loadGame: (state: GameState) => {
    set({ game: state, ui: initialUI() });
  },
}));
