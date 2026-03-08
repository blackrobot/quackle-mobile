import type { SquareBonus } from "./types.js";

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

/** Standard 15×15 bonus square layout (row, col) -> bonus */
const BONUS_MAP: Record<string, SquareBonus> = {};

function addSymmetric(r: number, c: number, bonus: SquareBonus) {
  for (const [rr, cc] of [
    [r, c], [r, 14 - c], [14 - r, c], [14 - r, 14 - c],
    [c, r], [c, 14 - r], [14 - c, r], [14 - c, 14 - r],
  ]) {
    BONUS_MAP[`${rr},${cc}`] = bonus;
  }
}

// Triple word
addSymmetric(0, 0, "triple-word");
addSymmetric(0, 7, "triple-word");

// Double word
addSymmetric(1, 1, "double-word");
addSymmetric(2, 2, "double-word");
addSymmetric(3, 3, "double-word");
addSymmetric(4, 4, "double-word");

// Triple letter
addSymmetric(1, 5, "triple-letter");
addSymmetric(5, 5, "triple-letter");

// Double letter
addSymmetric(0, 3, "double-letter");
addSymmetric(2, 6, "double-letter");
addSymmetric(3, 7, "double-letter");
addSymmetric(6, 6, "double-letter");

// Center
BONUS_MAP["7,7"] = "center";

export function getSquareBonus(row: number, col: number): SquareBonus {
  return BONUS_MAP[`${row},${col}`] || "none";
}

export function createEmptyBoard(): import("./types.js").BoardCell[] {
  const cells: import("./types.js").BoardCell[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      cells.push({ row, col, letter: null, isBlank: false });
    }
  }
  return cells;
}
