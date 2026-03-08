import type { BoardCell, BoardState, Direction, TilePlacement } from "./types.js";
import { TILE_DISTRIBUTION, TILE_SCORES, getSquareBonus } from "./constants.js";

/** Get cell at (row, col) from flat array */
export function getCell(board: BoardState, row: number, col: number): BoardCell | undefined {
  if (row < 0 || row >= board.size || col < 0 || col >= board.size) return undefined;
  return board.cells[row * board.size + col];
}

/** Check if the board is empty (no tiles placed) */
export function isBoardEmpty(board: BoardState): boolean {
  return board.cells.every((c) => c.letter === null);
}

// --- Scoring helpers ---

type ScoringTile = {
  row: number;
  col: number;
  letter: string;
  isNew: boolean;
  isBlank: boolean;
};

/** Score a single word given its tiles. Applies bonuses only for newly placed tiles. */
function scoreWordTiles(tiles: ScoringTile[]): number {
  if (tiles.length <= 1) return 0;
  let wordScore = 0;
  let wordMultiplier = 1;
  for (const tile of tiles) {
    const letterScore = tile.isBlank ? 0 : (TILE_SCORES[tile.letter] ?? 0);
    if (tile.isNew) {
      const bonus = getSquareBonus(tile.row, tile.col);
      if (bonus === "double-letter") wordScore += letterScore * 2;
      else if (bonus === "triple-letter") wordScore += letterScore * 3;
      else wordScore += letterScore;
      if (bonus === "double-word" || bonus === "center") wordMultiplier *= 2;
      if (bonus === "triple-word") wordMultiplier *= 3;
    } else {
      wordScore += letterScore;
    }
  }
  return wordScore * wordMultiplier;
}

/**
 * Collect the full word tiles along a direction, starting from (startRow, startCol)
 * and scanning backward to find the true start, then walking forward.
 */
function collectWordTiles(
  board: BoardState,
  placementMap: Map<string, TilePlacement>,
  startRow: number,
  startCol: number,
  direction: Direction,
): ScoringTile[] {
  const tiles: ScoringTile[] = [];
  let r = startRow;
  let c = startCol;

  // Scan backward to find the start of the word
  if (direction === "across") {
    while (c > 0 && (getCell(board, r, c - 1)?.letter || placementMap.has(`${r},${c - 1}`))) c--;
  } else {
    while (r > 0 && (getCell(board, r - 1, c)?.letter || placementMap.has(`${r - 1},${c}`))) r--;
  }

  // Walk forward collecting tiles
  while (r < board.size && c < board.size) {
    const key = `${r},${c}`;
    const placed = placementMap.get(key);
    const existing = getCell(board, r, c);
    if (placed) {
      tiles.push({ row: r, col: c, letter: placed.letter, isNew: true, isBlank: placed.isBlank });
    } else if (existing?.letter) {
      tiles.push({ row: r, col: c, letter: existing.letter, isNew: false, isBlank: existing.isBlank });
    } else {
      break;
    }
    if (direction === "across") c++;
    else r++;
  }

  return tiles;
}

/** Calculate score for a word placement on the board */
export function scoreWord(
  board: BoardState,
  placements: TilePlacement[],
  direction: Direction,
): number {
  if (placements.length === 0) return 0;

  const sorted = [...placements].sort((a, b) =>
    direction === "across" ? a.col - b.col : a.row - b.row,
  );
  const placementMap = new Map(placements.map((p) => [`${p.row},${p.col}`, p]));

  let totalScore = 0;

  // Score main word
  const mainTiles = collectWordTiles(board, placementMap, sorted[0].row, sorted[0].col, direction);
  totalScore += scoreWordTiles(mainTiles);

  // Score cross words formed by each new tile
  const crossDir: Direction = direction === "across" ? "down" : "across";
  for (const placement of placements) {
    const crossTiles = collectWordTiles(board, placementMap, placement.row, placement.col, crossDir);
    totalScore += scoreWordTiles(crossTiles);
  }

  // Bingo bonus: 50 points for using all 7 tiles
  if (placements.length === 7) totalScore += 50;

  return totalScore;
}

/** Create a shuffled tile bag */
export function createTileBag(seed?: number): string[] {
  const bag: string[] = [];
  for (const [letter, [count]] of Object.entries(TILE_DISTRIBUTION)) {
    for (let i = 0; i < count; i++) bag.push(letter);
  }
  // Simple seeded shuffle (Fisher-Yates with Lehmer LCG)
  let s = seed ?? Math.floor(Math.random() * 2147483647);
  const next = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

/** Draw tiles from bag to fill a rack */
export function drawTiles(bag: string[], count: number): { drawn: string[]; remaining: string[] } {
  const drawn = bag.slice(0, count);
  const remaining = bag.slice(count);
  return { drawn, remaining };
}

/**
 * Detect direction from placements.
 * For a single tile, infers direction by checking which axis has adjacent board tiles.
 * Returns "across" as default for isolated single tiles.
 */
export function detectDirection(
  placements: TilePlacement[],
  board?: BoardState,
): Direction {
  if (placements.length === 0) return "across";
  if (placements.length === 1) {
    if (board) {
      const { row, col } = placements[0];
      const hasVerticalNeighbor =
        !!getCell(board, row - 1, col)?.letter || !!getCell(board, row + 1, col)?.letter;
      const hasHorizontalNeighbor =
        !!getCell(board, row, col - 1)?.letter || !!getCell(board, row, col + 1)?.letter;
      if (hasVerticalNeighbor && !hasHorizontalNeighbor) return "down";
    }
    return "across";
  }
  const sameRow = placements.every((p) => p.row === placements[0].row);
  if (sameRow) return "across";
  const sameCol = placements.every((p) => p.col === placements[0].col);
  if (sameCol) return "down";
  // Tiles not in a line — caller should treat as invalid
  return "across";
}

/** Check whether all placements lie on the same row or column */
export function arePlacementsAligned(placements: TilePlacement[]): boolean {
  if (placements.length <= 1) return true;
  const sameRow = placements.every((p) => p.row === placements[0].row);
  const sameCol = placements.every((p) => p.col === placements[0].col);
  return sameRow || sameCol;
}

/** Get the word formed by placements + existing board tiles */
export function getFormedWord(
  board: BoardState,
  placements: TilePlacement[],
  direction: Direction,
): string {
  if (placements.length === 0) return "";

  const placementMap = new Map(placements.map((p) => [`${p.row},${p.col}`, p]));
  const sorted = [...placements].sort((a, b) =>
    direction === "across" ? a.col - b.col : a.row - b.row,
  );

  const tiles = collectWordTiles(board, placementMap, sorted[0].row, sorted[0].col, direction);
  return tiles.map((t) => t.letter).join("");
}
