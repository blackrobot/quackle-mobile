import { useCallback } from "react";
import { useGameStore } from "../game/store.js";
import { generateMockMoves } from "@quackle/engine-bridge";

/**
 * Hook that dispatches analysis requests.
 * Currently uses the mock engine directly.
 * Will be swapped to use the worker client when WASM is available.
 */
export function useAnalysis() {
  const analyze = useCallback(() => {
    const { game, ui } = useGameStore.getState();
    if (ui.isAnalyzing) return;

    useGameStore.getState().setAnalyzing(true);

    // Use mock engine (simulate async with setTimeout)
    setTimeout(() => {
      const rack = game.players[game.currentPlayer].rack.join("");
      const moves = generateMockMoves(game.board, rack, 15);
      useGameStore.getState().setCandidates(moves);
    }, 300);
  }, []);

  return { analyze };
}
