import { useEffect } from "react";
import { useGameStore } from "../features/game/store.js";
import { Board } from "../features/board/Board.js";
import { Rack } from "../features/rack/Rack.js";
import { MoveList } from "../features/analysis/MoveList.js";
import { ScoreBar } from "../features/game/ScoreBar.js";
import { GameControls } from "../features/game/GameControls.js";
import { BlankPicker } from "../features/rack/BlankPicker.js";
import { Header } from "../components/Header.js";
import { autoSave, getAutoSave } from "../lib/storage/persistence.js";

export function App() {
  const phase = useGameStore((s) => s.game.phase);
  const game = useGameStore((s) => s.game);
  const loadGame = useGameStore((s) => s.loadGame);

  // Auto-save on game state changes
  useEffect(() => {
    if (game.phase === "playing") {
      autoSave(game);
    }
  }, [game]);

  // Restore auto-save on mount
  useEffect(() => {
    const saved = getAutoSave();
    if (saved && saved.phase === "playing") {
      loadGame(saved);
    }
  }, [loadGame]);

  return (
    <div className="app">
      <Header />
      {phase === "not-started" ? (
        <StartScreen />
      ) : (
        <GameScreen />
      )}
    </div>
  );
}

function StartScreen() {
  const startGame = useGameStore((s) => s.startGame);

  return (
    <div className="start-screen">
      <h1>Quackle</h1>
      <p>A browser-based Scrabble analysis tool</p>
      <button className="btn btn-primary btn-large" onClick={() => startGame()}>
        New Game
      </button>
    </div>
  );
}

function GameScreen() {
  return (
    <div className="game-screen">
      <ScoreBar />
      <Board />
      <Rack />
      <GameControls />
      <MoveList />
      <BlankPicker />
    </div>
  );
}
