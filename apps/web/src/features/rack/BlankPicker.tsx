import { useGameStore } from "../game/store.js";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function BlankPicker() {
  const isOpen = useGameStore((s) => s.ui.blankPickerOpen);
  const confirmBlank = useGameStore((s) => s.confirmBlank);
  const cancelBlank = useGameStore((s) => s.cancelBlank);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={cancelBlank}>
      <div className="modal blank-picker" onClick={(e) => e.stopPropagation()}>
        <h3>Choose a letter for blank</h3>
        <div className="letter-grid">
          {LETTERS.map((letter) => (
            <button
              key={letter}
              className="letter-btn"
              onClick={() => confirmBlank(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
        <button className="btn btn-secondary" onClick={cancelBlank}>
          Cancel
        </button>
      </div>
    </div>
  );
}
