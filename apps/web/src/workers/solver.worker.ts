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

function respondError(id: string, code: string, message: string) {
  respond({ id, ok: false, type: "error", error: { code, message } });
}

function isValidRequest(data: unknown): data is WorkerRequest {
  return (
    typeof data === "object" &&
    data !== null &&
    "id" in data &&
    typeof (data as WorkerRequest).id === "string" &&
    "type" in data &&
    typeof (data as WorkerRequest).type === "string"
  );
}

function handleMessage(req: WorkerRequest) {
  switch (req.type) {
    case "init":
      initialized = true;
      respond({ id: req.id, ok: true, type: "result", payload: null });
      break;

    case "generateMoves": {
      if (!initialized) {
        respondError(req.id, "NOT_INITIALIZED", "Engine not initialized");
        return;
      }
      const { board, rack, limit } = req.payload;
      if (!board || typeof rack !== "string") {
        respondError(req.id, "INVALID_PAYLOAD", "Missing board or rack in generateMoves request");
        return;
      }
      const moves = generateMockMoves(board, rack, limit ?? 20);
      respond({ id: req.id, ok: true, type: "result", payload: moves });
      break;
    }

    case "cancel":
      respond({ id: req.id, ok: true, type: "result", payload: null });
      break;

    default:
      respondError(req.id, "UNKNOWN_REQUEST", `Unknown request type: ${(req as { type: string }).type}`);
  }
}

onmessage = (e: MessageEvent) => {
  if (!isValidRequest(e.data)) {
    console.warn("[solver-worker] Received invalid message:", e.data);
    return;
  }
  try {
    handleMessage(e.data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    respondError(e.data.id, "INTERNAL_ERROR", msg);
  }
};
