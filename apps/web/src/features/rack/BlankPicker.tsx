import { useEffect, useCallback } from "react";
import { useGameStore } from "../game/store.js";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function BlankPicker() {
  const isOpen = useGameStore((s) => s.ui.blankPickerOpen);
  const confirmBlank = useGameStore((s) => s.confirmBlank);
  const cancelBlank = useGameStore((s) => s.cancelBlank);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cancelBlank();
      } else if (e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
        confirmBlank(e.key.toUpperCase());
      }
    },
    [cancelBlank, confirmBlank],
  );

  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={cancelBlank}>
      <div
        className="modal blank-picker"
        role="dialog"
        aria-modal="true"
        aria-label="Choose a letter for blank tile"
        onClick={(e) => e.stopPropagation()}
      >
        <h3>Choose a letter for blank</h3>
        <div className="letter-grid" role="group" aria-label="Letter choices">
          {LETTERS.map((letter) => (
            <button
              key={letter}
              className="letter-btn"
              onClick={() => confirmBlank(letter)}
              aria-label={letter}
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
