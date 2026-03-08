import type { WorkerRequest, WorkerResponse } from "@quackle/shared";

/** Send a typed request to the worker and await a typed response */
export function createRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Build a typed worker request */
export function makeRequest<T extends WorkerRequest["type"]>(
  type: T,
  payload: Extract<WorkerRequest, { type: T }>["payload"],
): WorkerRequest {
  return { id: createRequestId(), type, payload } as WorkerRequest;
}

/** Type guard for successful responses */
export function isOkResponse(r: WorkerResponse): r is Extract<WorkerResponse, { ok: true }> {
  return r.ok === true;
}

/** Type guard for error responses */
export function isErrorResponse(r: WorkerResponse): r is Extract<WorkerResponse, { ok: false }> {
  return r.ok === false;
}
