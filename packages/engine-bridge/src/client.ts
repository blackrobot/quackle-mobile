import type {
  WorkerRequest,
  WorkerResponse,
  CandidateMove,
  InitOptions,
  BoardState,
  ResponsePayloadMap,
} from "@quackle/shared";
import { makeRequest, isOkResponse } from "./protocol.js";

type PendingRequest = {
  resolve: (value: ResponsePayloadMap[keyof ResponsePayloadMap]) => void;
  reject: (error: Error) => void;
};

/**
 * Client for communicating with the solver worker.
 * Handles request/response correlation and stale result suppression.
 */
export class SolverClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingRequest>();
  private initialized = false;
  private _generation = 0;

  constructor(private createWorker: () => Worker) {}

  /** Start the worker */
  start(): void {
    if (this.worker) return;
    this.worker = this.createWorker();
    this.worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      this.handleResponse(e.data);
    };
    this.worker.onerror = (e) => {
      for (const [, req] of this.pending) {
        req.reject(new Error(`Worker error: ${e.message}`));
      }
      this.pending.clear();
    };
  }

  /** Stop the worker */
  stop(): void {
    this.worker?.terminate();
    this.worker = null;
    this.initialized = false;
    for (const [, req] of this.pending) {
      req.reject(new Error("Worker terminated"));
    }
    this.pending.clear();
  }

  /** Initialize the engine with the given options */
  async init(options: InitOptions): Promise<void> {
    await this.send(makeRequest("init", options));
    this.initialized = true;
  }

  /** Generate candidate moves */
  async generateMoves(board: BoardState, rack: string, limit = 20): Promise<CandidateMove[]> {
    this.ensureReady();
    this._generation++;
    const gen = this._generation;
    const result = await this.send(makeRequest("generateMoves", { board, rack, limit }));
    // Stale result check — if another request was issued while waiting, discard
    if (gen !== this._generation) return [];
    return (result ?? []) as CandidateMove[];
  }

  /** Cancel current operation */
  cancel(): void {
    this._generation++;
    if (this.worker) {
      this.worker.postMessage(makeRequest("cancel", {} as Record<string, never>));
    }
  }

  get generation(): number {
    return this._generation;
  }

  get isReady(): boolean {
    return this.initialized && this.worker !== null;
  }

  private ensureReady(): void {
    if (!this.initialized) throw new Error("Engine not initialized. Call init() first.");
    if (!this.worker) throw new Error("Worker not started. Call start() first.");
  }

  private send(request: WorkerRequest): Promise<ResponsePayloadMap[keyof ResponsePayloadMap]> {
    if (!this.worker) throw new Error("Worker not started");
    return new Promise((resolve, reject) => {
      this.pending.set(request.id, { resolve, reject });
      this.worker!.postMessage(request);
    });
  }

  private handleResponse(response: WorkerResponse): void {
    if (response.type === "progress") return;
    const pending = this.pending.get(response.id);
    if (!pending) return;
    this.pending.delete(response.id);
    if (isOkResponse(response)) {
      pending.resolve(response.payload);
    } else {
      pending.reject(new Error(response.error.message));
    }
  }
}
