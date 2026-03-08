import { useGameStore } from "./store.js";

export function ScoreBar() {
  const players = useGameStore((s) => s.game.players);
  const currentPlayer = useGameStore((s) => s.game.currentPlayer);
  const tileBag = useGameStore((s) => s.game.tileBag);
  const turnNumber = useGameStore((s) => s.game.turnNumber);

  return (
    <div className="score-bar">
      {players.map((player, i) => (
        <div
          key={i}
          className={`score-player${currentPlayer === i ? " active" : ""}`}
        >
          <span className="player-name">{player.name}</span>
          <span className="player-score">{player.score}</span>
        </div>
      ))}
      <div className="game-info">
        <span className="turn-info">Turn {turnNumber}</span>
        <span className="bag-info">{tileBag.length} tiles left</span>
      </div>
    </div>
  );
}
