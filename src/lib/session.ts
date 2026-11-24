/**
 * Where an auth flow keeps its state between screens.
 *
 * One thing lives here now: the flow in progress. Which flow it is, the address the
 * code went to, when it was requested, and the short-lived verification token the
 * API issued for it. The session itself is a token pair and lives in
 * `src/lib/tokens.ts`.
 *
 * Session scoped on purpose. The flow belongs to one tab, a reload in the middle
 * of it must not strand anyone, and none of it belongs in a URL. Every read is
 * guarded so a server component can import this module without touching window.
 */

import type { AuthFlow } from "./otp.ts";

export type FlowState = {
  flow: AuthFlow;
  email: string;
  requestedAt: number;
  /** Set by the live branch of `src/lib/auth.ts` when the API issues one. */
  token?: string;
};

const FLOW_KEY = "iroyin.auth.flow";

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* A full or blocked storage is not worth failing a flow over. */
  }
}

function remove(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    /* see above */
  }
}

export function readFlow(): FlowState | null {
  return read<FlowState>(FLOW_KEY);
}

export function writeFlow(state: FlowState): void {
  write(FLOW_KEY, state);
}

export function clearFlow(): void {
  remove(FLOW_KEY);
}
