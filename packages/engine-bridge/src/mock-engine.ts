import type { BoardState, CandidateMove, Direction } from "@quackle/shared";
import { TILE_SCORES, getCell, isBoardEmpty } from "@quackle/shared";

/**
 * Mock engine that generates plausible-looking moves.
 * Used for UI development before the real WASM engine is available.
 */

const COMMON_WORDS = [
  "CAT", "DOG", "THE", "AND", "FOR", "ARE", "BUT", "NOT", "YOU", "ALL",
  "HER", "WAS", "ONE", "OUR", "OUT", "HAS", "HIS", "HOW", "MAN", "NEW",
  "NOW", "OLD", "SEE", "WAY", "WHO", "BOY", "DID", "ITS", "LET", "SAY",
  "SHE", "TOO", "USE", "DAD", "MOM", "SET", "RUN", "GOT", "HIM", "HAD",
  "QUIT", "QUIZ", "QUAY", "ZONE", "ZEAL", "JINX", "JAZZ", "JIVE",
  "TAXI", "TEXT", "APEX", "AXLE", "EXAM", "FLEX", "HOAX", "LYNX",
  "ABLE", "ALSO", "AREA", "ARMY", "AWAY", "BABY", "BACK", "BALL",
  "BAND", "BANK", "BASE", "BATH", "BEAR", "BEAT", "BEEN", "BELL",
  "BEST", "BIRD", "BLOW", "BLUE", "BOAT", "BODY", "BOMB", "BONE",
  "BOOK", "BORN", "BOTH", "BURN", "BUSY", "CALL", "CALM", "CAME",
  "STAR", "STAR", "STEM", "STEP", "STOP", "SURE", "TAKE", "TALE",
  "TALK", "TALL", "TEAM", "TERM", "TEST", "THAN", "THAT", "THEM",
  "RAIN", "RATE", "READ", "REAL", "REST", "RICH", "RIDE", "RING",
  "RISE", "RISK", "ROAD", "ROCK", "ROLE", "ROLL", "ROOF", "ROOM",
  "RULE", "SAFE", "SAID", "SAIL", "SALT", "SAME", "SAND", "SAVE",
  "ASTER", "RATES", "STARE", "TARES", "TEARS", "EARTHS", "HEARTS",
  "SATIRE", "RETAIN", "RETINA", "NASTIER", "RETAINS", "ANTSIER",
];

function canFormWord(word: string, rack: string): { canForm: boolean; tilesUsed: string[] } {
  const available = rack.split("");
  const used: string[] = [];
  for (const ch of word) {
    const idx = available.indexOf(ch);
    if (idx >= 0) {
      available.splice(idx, 1);
      used.push(ch);
    } else {
      const blankIdx = available.indexOf("?");
      if (blankIdx >= 0) {
        available.splice(blankIdx, 1);
        used.push("?");
      } else {
        return { canForm: false, tilesUsed: [] };
      }
    }
  }
  return { canForm: true, tilesUsed: used };
}

function wordScore(word: string, tilesUsed: string[]): number {
  let score = 0;
  let tileIdx = 0;
  for (const ch of word) {
    const tile = tilesUsed[tileIdx++];
    score += tile === "?" ? 0 : (TILE_SCORES[ch] ?? 0);
  }
  return score;
}

function findOpenPositions(
  board: BoardState,
): { row: number; col: number; direction: Direction }[] {
  const size = board.size;
  if (isBoardEmpty(board)) {
    const center = Math.floor(size / 2);
    return [{ row: center, col: center, direction: "across" }];
  }

  const positions: { row: number; col: number; direction: Direction }[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const cell = getCell(board, row, col);
      if (cell?.letter) {
        for (const dir of ["across", "down"] as Direction[]) {
          const dr = dir === "down" ? -1 : 0;
          const dc = dir === "across" ? -1 : 0;
          const nr = row + dr;
          const nc = col + dc;
          if (nr >= 0 && nc >= 0 && !getCell(board, nr, nc)?.letter) {
            positions.push({ row: nr, col: nc, direction: dir });
          }
        }
      }
    }
  }

  const center = Math.floor(size / 2);
  return positions.length > 0 ? positions : [{ row: center, col: center, direction: "across" }];
}

function fitsOnBoard(
  boardSize: number,
  row: number,
  col: number,
  direction: Direction,
  wordLen: number,
): boolean {
  if (direction === "across") return col + wordLen <= boardSize;
  return row + wordLen <= boardSize;
}

/** Compute the remaining rack tiles after using tilesUsed */
function computeLeave(rack: string, tilesUsed: string[]): string {
  const remaining = rack.split("");
  for (const tile of tilesUsed) {
    const idx = remaining.indexOf(tile);
    if (idx >= 0) remaining.splice(idx, 1);
  }
  return remaining.join("");
}

export function generateMockMoves(
  board: BoardState,
  rack: string,
  limit: number,
): CandidateMove[] {
  const rackUpper = rack.toUpperCase();
  const candidates: CandidateMove[] = [];
  const positions = findOpenPositions(board);

  for (const word of COMMON_WORDS) {
    const { canForm, tilesUsed } = canFormWord(word, rackUpper);
    if (!canForm) continue;

    for (const pos of positions) {
      if (!fitsOnBoard(board.size, pos.row, pos.col, pos.direction, word.length)) continue;

      const score = wordScore(word, tilesUsed);
      const bonus = getCell(board, pos.row, pos.col)?.letter ? 1.2 : 1;

      candidates.push({
        id: `mock-${candidates.length}`,
        word,
        row: pos.row,
        col: pos.col,
        direction: pos.direction,
        score: Math.round(score * bonus),
        tilesUsed,
        leave: computeLeave(rackUpper, tilesUsed),
      });

      if (candidates.length >= limit * 3) break;
    }
    if (candidates.length >= limit * 3) break;
  }

  // Sort by score descending, take top N
  candidates.sort((a, b) => b.score - a.score);

  // Dedupe by word+position
  const seen = new Set<string>();
  const result: CandidateMove[] = [];
  for (const c of candidates) {
    const key = `${c.word}-${c.row}-${c.col}-${c.direction}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ ...c, id: `move-${result.length}` });
    if (result.length >= limit) break;
  }

  return result;
}
