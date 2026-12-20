/**
 * Where the access and refresh tokens live.
 *
 * localStorage, so a reload and a second tab keep the session without a route
 * handler or a cookie decision. That choice has a cost worth stating once: any
 * script that runs in this origin can read these values, so a script injection is
 * a stolen session. The app already refuses to render untrusted HTML (report text
 * is sanitized by the API). The one exception is the public blog body, which is
 * sanitized by the API with an allow-list and rendered in a single component
 * (src/components/blog/post-body.tsx). That sanitiser is therefore part of the
 * session's protection, and the operator console's tokens sit in the same origin.
 *
 * A partial pair is treated as no session. Half a credential would fail later, in
 * the middle of a screen, with a stranger's error message.
 */

export const TOKENS_KEY = "reportlee.auth.tokens";

export type TokenPair = { accessToken: string; refreshToken: string };

/** The three storage methods used here, so a test can pass a plain object. */
export type TokenStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** localStorage, or null on the server and in a browser that blocks it. */
export function browserStorage(): TokenStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    /* Access can throw on its own when storage is blocked. */
    return null;
  }
}

function asPair(value: unknown): TokenPair | null {
  if (!value || typeof value !== "object") return null;
  const { accessToken, refreshToken } = value as Record<string, unknown>;
  if (typeof accessToken !== "string" || typeof refreshToken !== "string") {
    return null;
  }
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
}

export function readTokens(
  storage: TokenStorage | null = browserStorage(),
  key: string = TOKENS_KEY,
): TokenPair | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return asPair(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Answers false when the write did not happen, so a caller can report it. */
export function writeTokens(
  storage: TokenStorage | null,
  pair: TokenPair,
  key: string = TOKENS_KEY,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(pair));
    return true;
  } catch {
    /* A full or blocked storage must not throw inside a sign-in. */
    return false;
  }
}

export function clearTokens(
  storage: TokenStorage | null = browserStorage(),
  key: string = TOKENS_KEY,
): void {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    /* See above. */
  }
}

/** The frame's "is anyone signed in" question. Not access control. */
export function hasSession(
  storage: TokenStorage | null = browserStorage(),
): boolean {
  return readTokens(storage) !== null;
}
