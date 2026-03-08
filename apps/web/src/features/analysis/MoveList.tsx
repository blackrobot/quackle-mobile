import { useGameStore } from "../game/store.js";
import type { CandidateMove } from "@quackle/shared";

export function MoveList() {
  const candidates = useGameStore((s) => s.ui.candidates);
  const isAnalyzing = useGameStore((s) => s.ui.isAnalyzing);
  const applyCandidate = useGameStore((s) => s.applyCandidate);

  if (candidates.length === 0 && !isAnalyzing) return null;

  return (
    <div className="move-list-container">
      <h3>Suggestions</h3>
      {isAnalyzing && <div className="analyzing">Analyzing...</div>}
      {candidates.length > 0 && (
        <div className="move-list">
          {candidates.map((move) => (
            <MoveItem key={move.id} move={move} onApply={applyCandidate} />
          ))}
        </div>
      )}
    </div>
  );
}

function MoveItem({
  move,
  onApply,
}: {
  move: CandidateMove;
  onApply: (m: CandidateMove) => void;
}) {
  return (
    <button className="move-item" onClick={() => onApply(move)}>
      <span className="move-word">{move.word}</span>
      <span className="move-position">
        {move.row + 1}{String.fromCharCode(65 + move.col)}{" "}
        {move.direction === "across" ? "\u2192" : "\u2193"}
      </span>
      <span className="move-score">{move.score}</span>
    </button>
  );
}
