/** Core types for the Scrabble application */

// --- Board types ---

export type Direction = "across" | "down";

export type SquareBonus =
  | "none"
  | "double-letter"
  | "triple-letter"
  | "double-word"
  | "triple-word"
  | "center";

export type BoardCell = {
  row: number;
  col: number;
  letter: string | null;
  isBlank: boolean;
};

export type BoardState = {
  cells: BoardCell[];
  size: number;
};

// --- Player & game types ---

export type Player = {
  name: string;
  score: number;
  rack: string[];
};

export type GamePhase = "not-started" | "playing" | "game-over";

export type PlayedMove = {
  word: string;
  row: number;
  col: number;
  direction: Direction;
  score: number;
  player: number;
  tilesUsed: string[];
  turnNumber: number;
};

export type GameState = {
  board: BoardState;
  players: [Player, Player];
  currentPlayer: 0 | 1;
  tileBag: string[];
  moveHistory: PlayedMove[];
  phase: GamePhase;
  turnNumber: number;
};

// --- Move generation types ---

export type CandidateMove = {
  id: string;
  word: string;
  row: number;
  col: number;
  direction: Direction;
  score: number;
  equity?: number;
  leave?: string;
  tilesUsed: string[];
};

// --- Worker protocol types ---

export type InitOptions = {
  lexiconId: string;
  randomSeed?: number;
};

export type GenerateMovesRequest = {
  board: BoardState;
  rack: string;
  limit: number;
};

export type WorkerRequest =
  | { id: string; type: "init"; payload: InitOptions }
  | { id: string; type: "generateMoves"; payload: GenerateMovesRequest }
  | { id: string; type: "applyMove"; payload: { moveId: string } }
  | { id: string; type: "cancel"; payload: {} };

export type WorkerResponse =
  | { id: string; ok: true; type: "result"; payload: unknown }
  | { id: string; ok: true; type: "progress"; payload: { phase: string; percent?: number } }
  | { id: string; ok: false; type: "error"; error: { code: string; message: string } };

// --- Persistence types ---

export type SavedGame = {
  id: string;
  name: string;
  state: GameState;
  savedAt: number;
};

export type AppSettings = {
  lexiconId: string;
  playerNames: [string, string];
};

// --- Tile placement (UI-facing) ---

export type TilePlacement = {
  row: number;
  col: number;
  letter: string;
  isBlank: boolean;
  fromRackIndex: number;
};
