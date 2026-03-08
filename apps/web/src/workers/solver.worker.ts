/**
 * Solver Web Worker.
 *
 * Currently uses the mock engine. When the WASM engine is ready,
 * this worker will load the WASM module and use it instead.
 */
import type { WorkerRequest, WorkerResponse } from "@quackle/shared";
import { generateMockMoves } from "@quackle/engine-bridge";

let initialized = false;

function respond(msg: WorkerResponse) {
  postMessage(msg);
}

function handleMessage(req: WorkerRequest) {
  switch (req.type) {
    case "init":
      initialized = true;
      respond({ id: req.id, ok: true, type: "result", payload: null });
      break;

    case "generateMoves": {
      if (!initialized) {
        respond({
          id: req.id,
          ok: false,
          type: "error",
          error: { code: "NOT_INITIALIZED", message: "Engine not initialized" },
        });
        return;
      }
      const { board, rack, limit } = req.payload;
      const moves = generateMockMoves(board, rack, limit);
      respond({ id: req.id, ok: true, type: "result", payload: moves });
      break;
    }

    case "cancel":
      // Nothing to cancel in mock mode
      respond({ id: req.id, ok: true, type: "result", payload: null });
      break;

    default:
      respond({
        id: req.id,
        ok: false,
        type: "error",
        error: { code: "UNKNOWN_REQUEST", message: `Unknown request type` },
      });
  }
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  try {
    handleMessage(e.data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    respond({
      id: e.data.id,
      ok: false,
      type: "error",
      error: { code: "INTERNAL_ERROR", message: msg },
    });
  }
};
