import { BonusCode, type BoardCell, type SquareBonus } from "./types.js";

export const BOARD_SIZE = 15;
export const RACK_SIZE = 7;

/** Standard tile distribution: letter -> [count, pointValue] */
export const TILE_DISTRIBUTION: Record<string, [count: number, points: number]> = {
  A: [9, 1],  B: [2, 3],  C: [2, 3],  D: [4, 2],
  E: [12, 1], F: [2, 4],  G: [3, 2],  H: [2, 4],
  I: [9, 1],  J: [1, 8],  K: [1, 5],  L: [4, 1],
  M: [2, 3],  N: [6, 1],  O: [8, 1],  P: [2, 3],
  Q: [1, 10], R: [6, 1],  S: [4, 1],  T: [6, 1],
  U: [4, 1],  V: [2, 4],  W: [2, 4],  X: [1, 8],
  Y: [2, 4],  Z: [1, 10], "?": [2, 0],
};

export const TILE_SCORES: Record<string, number> = Object.fromEntries(
  Object.entries(TILE_DISTRIBUTION).map(([l, [, p]]) => [l, p])
);

/**
 * Flat 225-element lookup table for board bonus squares.
 * Index = row * 15 + col. Values are BonusCode enum members.
 */
const BONUS_TABLE = new Uint8Array(BOARD_SIZE * BOARD_SIZE);

function setBonusSymmetric(r: number, c: number, code: BonusCode) {
  for (const [rr, cc] of [
    [r, c], [r, 14 - c], [14 - r, c], [14 - r, 14 - c],
    [c, r], [c, 14 - r], [14 - c, r], [14 - c, 14 - r],
  ]) {
    BONUS_TABLE[rr * BOARD_SIZE + cc] = code;
  }
}

// Triple word
setBonusSymmetric(0, 0, BonusCode.TripleWord);
setBonusSymmetric(0, 7, BonusCode.TripleWord);

// Double word
setBonusSymmetric(1, 1, BonusCode.DoubleWord);
setBonusSymmetric(2, 2, BonusCode.DoubleWord);
setBonusSymmetric(3, 3, BonusCode.DoubleWord);
setBonusSymmetric(4, 4, BonusCode.DoubleWord);

// Triple letter
setBonusSymmetric(1, 5, BonusCode.TripleLetter);
setBonusSymmetric(5, 5, BonusCode.TripleLetter);

// Double letter
setBonusSymmetric(0, 3, BonusCode.DoubleLetter);
setBonusSymmetric(2, 6, BonusCode.DoubleLetter);
setBonusSymmetric(3, 7, BonusCode.DoubleLetter);
setBonusSymmetric(6, 6, BonusCode.DoubleLetter);

// Center
BONUS_TABLE[7 * BOARD_SIZE + 7] = BonusCode.Center;

const BONUS_CODE_TO_NAME: readonly SquareBonus[] = [
  "none", "double-letter", "triple-letter", "double-word", "triple-word", "center",
];

/** Look up the bonus for a board square. O(1) array index, no string allocation. */
export function getSquareBonus(row: number, col: number): SquareBonus {
  return BONUS_CODE_TO_NAME[BONUS_TABLE[row * BOARD_SIZE + col]] ?? "none";
}

/** Get the raw bonus code for a board square (avoids string allocation in hot paths). */
export function getSquareBonusCode(row: number, col: number): BonusCode {
  return BONUS_TABLE[row * BOARD_SIZE + col] as BonusCode;
}

export function createEmptyBoard(): BoardCell[] {
  const cells: BoardCell[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      cells.push({ row, col, letter: null, isBlank: false });
    }
  }
  return cells;
}
