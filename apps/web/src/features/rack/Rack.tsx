import { useGameStore } from "../game/store.js";
import { TILE_SCORES } from "@quackle/shared";

export function Rack() {
  const game = useGameStore((s) => s.game);
  const selectedRackIndex = useGameStore((s) => s.ui.selectedRackIndex);
  const placements = useGameStore((s) => s.ui.placements);
  const selectRackTile = useGameStore((s) => s.selectRackTile);

  const rack = game.players[game.currentPlayer].rack;
  const usedIndices = new Set(placements.map((p) => p.fromRackIndex));

  return (
    <div className="rack-container">
      <div className="rack">
        {rack.map((tile, i) => {
          const isUsed = usedIndices.has(i);
          const isSelected = selectedRackIndex === i;
          const isBlank = tile === "?";
          const points = TILE_SCORES[tile] ?? 0;

          return (
            <button
              key={i}
              className={[
                "rack-tile",
                isSelected ? "selected" : "",
                isUsed ? "used" : "",
                isBlank ? "blank-tile" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => !isUsed && selectRackTile(i)}
              disabled={isUsed}
              aria-label={`Tile ${isBlank ? "blank" : tile}, ${points} points${isSelected ? ", selected" : ""}`}
            >
              <span className="rack-tile-letter">{isBlank ? "?" : tile}</span>
              <span className="rack-tile-points">{points}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
