import type { BoardCell, BoardState, Direction, TilePlacement } from "./types.js";
import { BOARD_SIZE, TILE_DISTRIBUTION, TILE_SCORES, getSquareBonus } from "./constants.js";

/** Get cell at (row, col) from flat array */
export function getCell(board: BoardState, row: number, col: number): BoardCell | undefined {
  if (row < 0 || row >= board.size || col < 0 || col >= board.size) return undefined;
  return board.cells[row * board.size + col];
}

/** Check if the board is empty (no tiles placed) */
export function isBoardEmpty(board: BoardState): boolean {
  return board.cells.every((c) => c.letter === null);
}

/** Calculate score for a word placement on the board */
export function scoreWord(
  board: BoardState,
  placements: TilePlacement[],
  direction: Direction,
): number {
  if (placements.length === 0) return 0;

  // Sort placements by position
  const sorted = [...placements].sort((a, b) =>
    direction === "across" ? a.col - b.col : a.row - b.row,
  );

  // Build the full word including existing tiles
  const mainWordTiles: { row: number; col: number; letter: string; isNew: boolean; isBlank: boolean }[] = [];
  const startRow = sorted[0].row;
  const startCol = sorted[0].col;

  // Find the start of the word (scan backward for existing tiles)
  let r = startRow;
  let c = startCol;
  if (direction === "across") {
    while (c > 0 && getCell(board, r, c - 1)?.letter) c--;
  } else {
    while (r > 0 && getCell(board, r - 1, c)?.letter) r--;
  }

  // Walk forward collecting the word
  const placementMap = new Map(placements.map((p) => [`${p.row},${p.col}`, p]));
  while (r < BOARD_SIZE && c < BOARD_SIZE) {
    const existing = getCell(board, r, c);
    const placed = placementMap.get(`${r},${c}`);
    if (placed) {
      mainWordTiles.push({ row: r, col: c, letter: placed.letter, isNew: true, isBlank: placed.isBlank });
    } else if (existing?.letter) {
      mainWordTiles.push({ row: r, col: c, letter: existing.letter, isNew: false, isBlank: existing.isBlank });
    } else {
      break;
    }
    if (direction === "across") c++;
    else r++;
  }

  let totalScore = 0;

  // Score main word
  if (mainWordTiles.length > 1) {
    let wordScore = 0;
    let wordMultiplier = 1;
    for (const tile of mainWordTiles) {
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
    totalScore += wordScore * wordMultiplier;
  }

  // Score cross words formed by each new tile
  const crossDir: Direction = direction === "across" ? "down" : "across";
  for (const placement of placements) {
    const crossTiles: { letter: string; isNew: boolean; isBlank: boolean; row: number; col: number }[] = [];
    let cr = placement.row;
    let cc = placement.col;

    // Scan backward
    if (crossDir === "across") {
      while (cc > 0 && getCell(board, cr, cc - 1)?.letter) cc--;
    } else {
      while (cr > 0 && getCell(board, cr - 1, cc)?.letter) cr--;
    }

    // Walk forward
    while (cr < BOARD_SIZE && cc < BOARD_SIZE) {
      const key = `${cr},${cc}`;
      const placed = placementMap.get(key);
      const existing = getCell(board, cr, cc);
      if (placed) {
        crossTiles.push({ letter: placed.letter, isNew: true, isBlank: placed.isBlank, row: cr, col: cc });
      } else if (existing?.letter) {
        crossTiles.push({ letter: existing.letter, isNew: false, isBlank: existing.isBlank, row: cr, col: cc });
      } else {
        break;
      }
      if (crossDir === "across") cc++;
      else cr++;
    }

    if (crossTiles.length > 1) {
      let wordScore = 0;
      let wordMultiplier = 1;
      for (const tile of crossTiles) {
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
      totalScore += wordScore * wordMultiplier;
    }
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
  // Simple seeded shuffle (Fisher-Yates)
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

/** Detect direction from placements */
export function detectDirection(placements: TilePlacement[]): Direction | null {
  if (placements.length <= 1) return null;
  const sameRow = placements.every((p) => p.row === placements[0].row);
  if (sameRow) return "across";
  const sameCol = placements.every((p) => p.col === placements[0].col);
  if (sameCol) return "down";
  return null;
}

/** Get the word formed by placements + existing board tiles */
export function getFormedWord(
  board: BoardState,
  placements: TilePlacement[],
  direction: Direction,
): string {
  if (placements.length === 0) return "";
  const sorted = [...placements].sort((a, b) =>
    direction === "across" ? a.col - b.col : a.row - b.row,
  );

  let r = sorted[0].row;
  let c = sorted[0].col;

  // Scan backward
  if (direction === "across") {
    while (c > 0 && getCell(board, r, c - 1)?.letter) c--;
  } else {
    while (r > 0 && getCell(board, r - 1, c)?.letter) r--;
  }

  const placementMap = new Map(placements.map((p) => [`${p.row},${p.col}`, p]));
  let word = "";
  while (r < BOARD_SIZE && c < BOARD_SIZE) {
    const placed = placementMap.get(`${r},${c}`);
    const existing = getCell(board, r, c);
    if (placed) {
      word += placed.letter;
    } else if (existing?.letter) {
      word += existing.letter;
    } else {
      break;
    }
    if (direction === "across") c++;
    else r++;
  }
  return word;
}
