import { useGameStore } from "../game/store.js";
import { BOARD_SIZE, getSquareBonus } from "@quackle/shared";
import type { SquareBonus } from "@quackle/shared";

const BONUS_LABELS: Record<SquareBonus, string> = {
  none: "",
  "double-letter": "DL",
  "triple-letter": "TL",
  "double-word": "DW",
  "triple-word": "TW",
  center: "\u2605",
};

const BONUS_CLASSES: Record<SquareBonus, string> = {
  none: "",
  "double-letter": "sq-dl",
  "triple-letter": "sq-tl",
  "double-word": "sq-dw",
  "triple-word": "sq-tw",
  center: "sq-center",
};

export function Board() {
  const board = useGameStore((s) => s.game.board);
  const placements = useGameStore((s) => s.ui.placements);
  const selectedRackIndex = useGameStore((s) => s.ui.selectedRackIndex);
  const placeTile = useGameStore((s) => s.placeTile);
  const removePlacement = useGameStore((s) => s.removePlacement);

  const placementMap = new Map(
    placements.map((p) => [`${p.row},${p.col}`, p]),
  );

  const handleCellClick = (row: number, col: number) => {
    const placement = placementMap.get(`${row},${col}`);
    if (placement) {
      removePlacement(row, col);
      return;
    }
    if (selectedRackIndex !== null) {
      placeTile(row, col);
    }
  };

  return (
    <div className="board-container">
      <div
        className="board"
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)`,
        }}
      >
        {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => {
          const row = Math.floor(i / BOARD_SIZE);
          const col = i % BOARD_SIZE;
          const cell = board.cells[i];
          const placement = placementMap.get(`${row},${col}`);
          const bonus = getSquareBonus(row, col);
          const hasTile = cell.letter !== null || placement !== undefined;
          const isPlaced = placement !== undefined;

          return (
            <button
              key={i}
              className={[
                "cell",
                BONUS_CLASSES[bonus],
                hasTile ? "has-tile" : "",
                isPlaced ? "placed" : "",
                selectedRackIndex !== null && !hasTile ? "target" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => handleCellClick(row, col)}
              aria-label={`Row ${row + 1}, Column ${col + 1}${cell.letter ? `, ${cell.letter}` : ""}`}
            >
              {placement ? (
                <span className={`tile-letter${placement.isBlank ? " blank" : ""}`}>
                  {placement.letter}
                </span>
              ) : cell.letter ? (
                <span className={`tile-letter${cell.isBlank ? " blank" : ""}`}>
                  {cell.letter}
                </span>
              ) : (
                <span className="bonus-label">{BONUS_LABELS[bonus]}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
