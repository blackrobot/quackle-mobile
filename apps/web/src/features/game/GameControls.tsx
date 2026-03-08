import { useGameStore } from "./store.js";
import { useAnalysis } from "../analysis/useAnalysis.js";

export function GameControls() {
  const placements = useGameStore((s) => s.ui.placements);
  const message = useGameStore((s) => s.ui.message);
  const phase = useGameStore((s) => s.game.phase);
  const submitMove = useGameStore((s) => s.submitMove);
  const passTurn = useGameStore((s) => s.passTurn);
  const clearPlacements = useGameStore((s) => s.clearPlacements);
  const startGame = useGameStore((s) => s.startGame);
  const { analyze } = useAnalysis();

  if (phase === "game-over") {
    return (
      <div className="game-controls">
        <div className="game-over-msg">Game Over!</div>
        <button className="btn btn-primary" onClick={startGame}>
          New Game
        </button>
      </div>
    );
  }

  return (
    <div className="game-controls">
      {message && <div className="message">{message}</div>}
      <div className="controls-row">
        <button
          className="btn btn-primary"
          onClick={submitMove}
          disabled={placements.length === 0}
        >
          Play
        </button>
        <button className="btn btn-secondary" onClick={analyze}>
          Suggest
        </button>
        <button
          className="btn btn-secondary"
          onClick={clearPlacements}
          disabled={placements.length === 0}
        >
          Clear
        </button>
        <button className="btn btn-ghost" onClick={passTurn}>
          Pass
        </button>
      </div>
    </div>
  );
}
