import type { WorkerRequest, WorkerResponse } from "@quackle/shared";

/** Generate a unique request ID */
export function createRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Build a typed worker request. Generic ensures payload matches the request type. */
export function makeRequest<T extends WorkerRequest["type"]>(
  type: T,
  payload: Extract<WorkerRequest, { type: T }>["payload"],
): Extract<WorkerRequest, { type: T }> {
  return { id: createRequestId(), type, payload } as Extract<WorkerRequest, { type: T }>;
}

/** Type guard for successful responses */
export function isOkResponse(
  r: WorkerResponse,
): r is Extract<WorkerResponse, { ok: true; type: "result" }> {
  return r.ok === true && r.type === "result";
}

/** Type guard for error responses */
export function isErrorResponse(r: WorkerResponse): r is Extract<WorkerResponse, { ok: false }> {
  return r.ok === false;
}
