import { memo, useMemo, useCallback } from "react";
import { useGameStore } from "../game/store.js";
import { getSquareBonus } from "@quackle/shared";
import type { SquareBonus, BoardCell, TilePlacement } from "@quackle/shared";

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

type CellProps = {
  cell: BoardCell;
  placement: TilePlacement | undefined;
  bonus: SquareBonus;
  isTarget: boolean;
  onClick: () => void;
};

const Cell = memo(function Cell({ cell, placement, bonus, isTarget, onClick }: CellProps) {
  const hasTile = cell.letter !== null || placement !== undefined;
  const isPlaced = placement !== undefined;

  const className = [
    "cell",
    BONUS_CLASSES[bonus],
    hasTile ? "has-tile" : "",
    isPlaced ? "placed" : "",
    isTarget ? "target" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={className}
      onClick={onClick}
      aria-label={`Row ${cell.row + 1}, Column ${cell.col + 1}${cell.letter ? `, letter ${cell.letter}` : ""}${placement ? `, placed ${placement.letter}` : ""}`}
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
});

export function Board() {
  const board = useGameStore((s) => s.game.board);
  const placements = useGameStore((s) => s.ui.placements);
  const selectedRackIndex = useGameStore((s) => s.ui.selectedRackIndex);
  const placeTile = useGameStore((s) => s.placeTile);
  const removePlacement = useGameStore((s) => s.removePlacement);

  const placementMap = useMemo(
    () => new Map(placements.map((p) => [`${p.row},${p.col}`, p])),
    [placements],
  );

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      const placement = placementMap.get(`${row},${col}`);
      if (placement) {
        removePlacement(row, col);
        return;
      }
      if (selectedRackIndex !== null) {
        placeTile(row, col);
      }
    },
    [placementMap, selectedRackIndex, placeTile, removePlacement],
  );

  const hasSelection = selectedRackIndex !== null;

  return (
    <div className="board-container">
      <div className="board" role="grid" aria-label="Scrabble board">
        {board.cells.map((cell, i) => {
          const key = `${cell.row},${cell.col}`;
          const placement = placementMap.get(key);
          const bonus = getSquareBonus(cell.row, cell.col);
          const hasTile = cell.letter !== null || placement !== undefined;

          return (
            <Cell
              key={i}
              cell={cell}
              placement={placement}
              bonus={bonus}
              isTarget={hasSelection && !hasTile}
              onClick={() => handleCellClick(cell.row, cell.col)}
            />
          );
        })}
      </div>
    </div>
  );
}
