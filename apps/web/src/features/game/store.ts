import { create } from "zustand";
import type {
  GameState,
  TilePlacement,
  CandidateMove,
  PlayedMove,
  Player,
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
  arePlacementsAligned,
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

  startGame: () => void;
  selectRackTile: (index: number) => void;
  placeTile: (row: number, col: number) => void;
  removePlacement: (row: number, col: number) => void;
  clearPlacements: () => void;
  confirmBlank: (letter: string) => void;
  cancelBlank: () => void;
  submitMove: () => void;
  passTurn: () => void;
  applyCandidate: (move: CandidateMove) => void;
  requestAnalysis: () => void;
  setCandidates: (moves: CandidateMove[]) => void;
  setAnalyzing: (v: boolean) => void;
  setMessage: (msg: string | null) => void;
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

// --- Pure helpers for submitMove ---

/** Apply tile placements to the board, returning new cells array */
function applyPlacementsToBoard(game: GameState, placements: TilePlacement[]): typeof game.board.cells {
  const newCells = [...game.board.cells];
  for (const p of placements) {
    const idx = p.row * game.board.size + p.col;
    newCells[idx] = { row: p.row, col: p.col, letter: p.letter, isBlank: p.isBlank };
  }
  return newCells;
}

/** Remove used tiles from rack and draw replacements from bag */
function replenishRack(
  player: Player,
  placements: TilePlacement[],
  tileBag: string[],
): { newRack: string[]; remaining: string[] } {
  const usedIndices = new Set(placements.map((p) => p.fromRackIndex));
  const newRack = player.rack.filter((_, i) => !usedIndices.has(i));
  const tilesNeeded = RACK_SIZE - newRack.length;
  const { drawn, remaining } = drawTiles(tileBag, tilesNeeded);
  newRack.push(...drawn);
  return { newRack, remaining };
}

/** Build a PlayedMove record from placements */
function buildPlayedMove(
  game: GameState,
  placements: TilePlacement[],
  direction: Direction,
): PlayedMove {
  const word = getFormedWord(game.board, placements, direction);
  const score = scoreWord(game.board, placements, direction);
  const sorted = [...placements].sort((a, b) =>
    direction === "across" ? a.col - b.col : a.row - b.row,
  );
  return {
    kind: "play",
    word,
    row: sorted[0].row,
    col: sorted[0].col,
    direction,
    score,
    player: game.currentPlayer,
    tilesUsed: placements.map((p) => p.isBlank ? "?" : p.letter),
    turnNumber: game.turnNumber,
  };
}

/** Convert a CandidateMove into TilePlacements relative to the current rack */
function candidateToTilePlacements(
  move: CandidateMove,
  game: GameState,
): TilePlacement[] {
  const placements: TilePlacement[] = [];
  const rack = game.players[game.currentPlayer].rack;
  const usedIndices = new Set<number>();
  let tilesPlaced = 0;

  for (let i = 0; i < move.word.length; i++) {
    const r = move.direction === "down" ? move.row + i : move.row;
    const c = move.direction === "across" ? move.col + i : move.col;
    const existing = getCell(game.board, r, c);
    if (existing?.letter) continue;

    const letter = move.word[i];
    const tileUsed = move.tilesUsed[tilesPlaced] ?? letter;
    const isBlank = tileUsed === "?";
    tilesPlaced++;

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

    placements.push({ row: r, col: c, letter, isBlank, fromRackIndex: rackIdx });
  }

  return placements;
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

    if (ui.selectedRackIndex === index) {
      set({ ui: { ...ui, selectedRackIndex: null } });
      return;
    }

    const alreadyPlaced = ui.placements.some((p) => p.fromRackIndex === index);
    if (alreadyPlaced) return;

    set({ ui: { ...ui, selectedRackIndex: index } });
  },

  placeTile: (row: number, col: number) => {
    const { ui, game } = get();
    if (ui.selectedRackIndex === null) return;

    const existing = getCell(game.board, row, col);
    if (existing?.letter) return;

    if (ui.placements.some((p) => p.row === row && p.col === col)) return;

    const rack = game.players[game.currentPlayer].rack;
    const tile = rack[ui.selectedRackIndex];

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
      row, col, letter: tile, isBlank: false, fromRackIndex: ui.selectedRackIndex,
    };

    set({
      ui: { ...ui, placements: [...ui.placements, placement], selectedRackIndex: null },
    });
  },

  removePlacement: (row: number, col: number) => {
    const { ui } = get();
    set({
      ui: { ...ui, placements: ui.placements.filter((p) => !(p.row === row && p.col === col)) },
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

    // Validate alignment
    if (!arePlacementsAligned(ui.placements)) {
      set({ ui: { ...ui, message: "Tiles must be in a straight line" } });
      return;
    }

    const direction = detectDirection(ui.placements, game.board);
    const move = buildPlayedMove(game, ui.placements, direction);
    const newCells = applyPlacementsToBoard(game, ui.placements);

    const player = game.players[game.currentPlayer];
    const { newRack, remaining } = replenishRack(player, ui.placements, game.tileBag);

    const newPlayers = [...game.players] as [Player, Player];
    newPlayers[game.currentPlayer] = {
      ...player,
      score: player.score + move.score,
      rack: newRack,
    };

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
    const passMove: PlayedMove = {
      kind: "pass",
      word: "",
      row: 0,
      col: 0,
      direction: "across",
      score: 0,
      player: game.currentPlayer,
      tilesUsed: [],
      turnNumber: game.turnNumber,
    };
    set({
      game: {
        ...game,
        currentPlayer: game.currentPlayer === 0 ? 1 : 0,
        moveHistory: [...game.moveHistory, passMove],
        turnNumber: game.turnNumber + 1,
      },
      ui: initialUI(),
    });
  },

  applyCandidate: (move: CandidateMove) => {
    const { game } = get();
    const placements = candidateToTilePlacements(move, game);
    if (placements.length === 0) return;
    set({ ui: { ...get().ui, placements } });
    get().submitMove();
  },

  requestAnalysis: () => {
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
